// Supabase Edge Function: auto-issue-and-email-certificate
// Server-side automatic (or admin-triggered resend) certificate issuance + PDF generation + Gmail SMTP dispatch.
// Enforces:
//   1. Caller authentication & role/course scope checks (student self-only; staff within assigned courses).
//   2. Server-side eligibility via check_course_certificate_eligibility (except already force-issued manual resends).
//   3. Claim-before-send lock (status = 'sending') via unique_cert_email_sent_batch covering ('sending', 'sent')
//      plus cross-batch_key check so an eligible student's certificate is never auto-sent twice.
//   4. Single shared PDF drawing engine (_shared/certificatePdfRenderer.js) for BOTH Default and 3:2 uploaded templates.
//   5. Character safety validation (blocks broken PDFs for Tamil / non-Latin characters, logs failure for admins).
//   6. Never falls back to Default if an assigned uploaded template fails to load.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { jsPDF } from 'npm:jspdf@2.5.1';
import nodemailer from 'npm:nodemailer@6.9.10';
import {
  CERTIFICATE_BASE_DIMENSIONS,
  CERTIFICATE_DEFAULT_BADGE_TITLE,
  CERTIFICATE_DEFAULT_SIGNATORY_NAME,
  CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
  drawDefaultCertificateToPdfDoc,
  drawUploadedTemplateCertificateToPdfDoc,
  formatBatchCertificateDateRange,
  normalizeCertificateLayout,
  validatePdfRenderableCharacters,
} from '../_shared/certificatePdfRenderer.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STALE_CLAIM_MS = 5 * 60 * 1000;

interface AutoCertRequestBody {
  courseId?: string;
  batchId?: string;
  studentId?: string;
  manualResend?: boolean;
  batchKey?: string;
  overrideToEmail?: string;
  includeCreditsScore?: boolean;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeErrorMessage(rawMessage: string, secrets: string[]): string {
  let clean = rawMessage || 'Certificate email dispatch failed';
  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      clean = clean.split(secret).join('[REDACTED]');
    }
  }
  return clean.slice(0, 450);
}

function isLocalhostUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.localhost')
    );
  } catch {
    return true;
  }
}

function resolveDeployedBaseUrl(requestOrigin: string | null): string | null {
  const candidates = [
    Deno.env.get('SITE_URL'),
    Deno.env.get('APP_BASE_URL'),
    Deno.env.get('PUBLIC_SITE_URL'),
    Deno.env.get('DEPLOYED_SITE_URL'),
    requestOrigin,
  ];
  for (const candidate of candidates) {
    const trimmed = (candidate || '').trim();
    if (trimmed && /^https?:\/\//i.test(trimmed) && !isLocalhostUrl(trimmed)) {
      return trimmed.replace(/\/+$/, '');
    }
  }
  return null;
}

function detectImageFormat(bytes: Uint8Array): 'PNG' | 'JPEG' | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'PNG';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'JPEG';
  }
  return null;
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function fetchImageAsTypedPayload(
  url: string
): Promise<{ bytes: Uint8Array; format: 'PNG' | 'JPEG' }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch certificate template image (${url}): HTTP ${response.status} ${response.statusText || ''}`.trim()
    );
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const format = detectImageFormat(bytes);
  if (!format) {
    throw new Error('Uploaded certificate template file is not a valid PNG or JPG image.');
  }
  return { bytes, format };
}

async function tryFetchDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    const fmt = detectImageFormat(bytes);
    if (!fmt) return null;
    const mime = fmt === 'PNG' ? 'image/png' : 'image/jpeg';
    return `data:${mime};base64,${uint8ToBase64(bytes)}`;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const gmailUser = (Deno.env.get('GMAIL_USER') ?? '').trim();
  const gmailAppPassword = (Deno.env.get('GMAIL_APP_PASSWORD') ?? '').trim();

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse({ success: false, error: 'Supabase environment variables are missing' }, 500);
  }
  if (!gmailUser || !gmailAppPassword) {
    return jsonResponse(
      { success: false, error: 'GMAIL_USER and GMAIL_APP_PASSWORD secrets are not configured' },
      500
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ success: false, error: 'Missing Authorization header' }, 401);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authErr,
  } = await userClient.auth.getUser();

  if (authErr || !user) {
    return jsonResponse({ success: false, error: 'Invalid or expired authentication token' }, 401);
  }

  let body: AutoCertRequestBody;
  try {
    body = (await req.json()) as AutoCertRequestBody;
  } catch {
    return jsonResponse({ success: false, error: 'Invalid JSON request body' }, 400);
  }

  let courseId = (body.courseId || '').trim();
  const batchId = (body.batchId || '').trim();
  if (!courseId && !batchId) {
    return jsonResponse({ success: false, error: 'courseId or batchId is required' }, 400);
  }

  const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

  let batchRow: any = null;
  if (batchId) {
    const { data: fetchedBatch, error: batchErr } = await serviceClient
      .from('batches')
      .select('id, course_id, name, starts_on, ends_on, timezone, pass_credits, finalized_at, status')
      .eq('id', batchId)
      .maybeSingle();
    if (batchErr || !fetchedBatch) {
      return jsonResponse({ success: false, error: 'Batch not found' }, 404);
    }
    batchRow = fetchedBatch;
    if (!courseId) {
      courseId = String(fetchedBatch.course_id || '').trim();
    }
  }

  const { data: callerProfile, error: callerErr } = await serviceClient
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (callerErr || !callerProfile) {
    return jsonResponse({ success: false, error: 'Caller profile not found' }, 403);
  }

  const callerRole = String(callerProfile.role || 'student');
  const isStaffAdmin = ['admin', 'super_admin', 'master_admin'].includes(callerRole);
  const isInstructor = callerRole === 'instructor';
  const requestedStudentId = (body.studentId || '').trim() || user.id;
  const manualResend = Boolean(body.manualResend && isStaffAdmin);

  // Enforce caller permissions & course scope
  if (requestedStudentId !== user.id) {
    if (!isStaffAdmin && !isInstructor) {
      return jsonResponse(
        { success: false, error: 'Forbidden: Students can only trigger their own certificate.' },
        403
      );
    }
    if (callerRole === 'admin') {
      const { data: adminScope } = await serviceClient
        .from('course_admins')
        .select('id')
        .eq('course_id', courseId)
        .eq('admin_id', user.id)
        .maybeSingle();
      if (!adminScope) {
        return jsonResponse(
          { success: false, error: 'Forbidden: You are not assigned to this course.' },
          403
        );
      }
    } else if (isInstructor) {
      const { data: instScope } = await serviceClient
        .from('course_instructors')
        .select('id')
        .eq('course_id', courseId)
        .eq('instructor_id', user.id)
        .maybeSingle();
      if (!instScope) {
        return jsonResponse(
          { success: false, error: 'Forbidden: You are not an instructor for this course.' },
          403
        );
      }
    }
  }

  // Verify student, course & eligibility on the server
  const [{ data: courseRow, error: courseErr }, { data: studentRow, error: studentErr }] =
    await Promise.all([
      serviceClient
        .from('courses')
        .select('id, title, place, workshop_id, certificate_template_id')
        .eq('id', courseId)
        .maybeSingle(),
      serviceClient
        .from('profiles')
        .select('id, full_name, email, college_name, department')
        .eq('id', requestedStudentId)
        .maybeSingle(),
    ]);

  if (courseErr || !courseRow) {
    return jsonResponse({ success: false, error: 'Course not found' }, 404);
  }
  if (studentErr || !studentRow) {
    return jsonResponse({ success: false, error: 'Student profile not found' }, 404);
  }

  let { data: certRow } = batchId
    ? await serviceClient
        .from('certificates')
        .select('id, certificate_number, student_id, course_id, workshop_id, batch_id, issue_date, completion_date, status, overall_score, grade, is_force_issued')
        .eq('student_id', requestedStudentId)
        .eq('batch_id', batchId)
        .maybeSingle()
    : await serviceClient
        .from('certificates')
        .select('id, certificate_number, student_id, course_id, workshop_id, batch_id, issue_date, completion_date, status, overall_score, grade, is_force_issued')
        .eq('student_id', requestedStudentId)
        .eq('course_id', courseId)
        .is('batch_id', null)
        .maybeSingle();

  const { data: eligData, error: eligErr } = batchId
    ? await serviceClient.rpc('check_batch_certificate_eligibility', {
        p_batch_id: batchId,
        p_student_id: requestedStudentId,
      })
    : await serviceClient.rpc('check_course_certificate_eligibility', {
        p_student_id: requestedStudentId,
        p_course_id: courseId,
      });

  if (eligErr) {
    return jsonResponse(
      { success: false, error: `Eligibility check failed: ${eligErr.message}` },
      500
    );
  }

  const allowForceIssuedResend =
    manualResend && certRow?.status === 'issued' && Boolean(certRow?.is_force_issued);

  if (!allowForceIssuedResend && !eligData?.is_eligible) {
    return jsonResponse(
      {
        success: false,
        eligible: false,
        error: eligData?.reason || eligData?.status_label || 'Student is not yet eligible for this certificate.',
      },
      403
    );
  }

  // Issue certificate on the server if it does not yet exist
  if (!certRow) {
    if (batchId) {
      const earned = Number(eligData?.earned_credits ?? 0);
      const maxCr = Number(eligData?.effective_max ?? 0);
      const realScore = maxCr > 0 ? Math.min(100, Math.max(0, Math.round((earned / maxCr) * 100))) : null;
      const finalGrade =
        realScore !== null
          ? realScore >= 90
            ? 'A+'
            : realScore >= 80
            ? 'A'
            : realScore >= 70
            ? 'B+'
            : realScore >= 50
            ? 'B'
            : 'C'
          : null;
      const today = new Date().toISOString().split('T')[0];
      const completionDay = batchRow?.ends_on ? String(batchRow.ends_on).split('T')[0] : today;
      const generatedNumber = `TNV-${new Date().getFullYear()}-B${Math.floor(100000 + Math.random() * 900000)}`;

      const { data: insertedCert, error: insertCertErr } = await serviceClient
        .from('certificates')
        .insert({
          student_id: requestedStudentId,
          course_id: courseId,
          workshop_id: courseRow.workshop_id || null,
          batch_id: batchId,
          certificate_number: generatedNumber,
          issue_date: today,
          completion_date: completionDay,
          status: 'issued',
          issued_by: user.id,
          overall_score: realScore,
          grade: finalGrade,
          is_force_issued: false,
        })
        .select('id, certificate_number, student_id, course_id, workshop_id, batch_id, issue_date, completion_date, status, overall_score, grade, is_force_issued')
        .single();

      if (insertCertErr) {
        if (insertCertErr.code === '23505') {
          const { data: raceCert } = await serviceClient
            .from('certificates')
            .select('id, certificate_number, student_id, course_id, workshop_id, batch_id, issue_date, completion_date, status, overall_score, grade, is_force_issued')
            .eq('student_id', requestedStudentId)
            .eq('batch_id', batchId)
            .maybeSingle();
          certRow = raceCert;
        } else {
          return jsonResponse(
            { success: false, error: `Failed to issue batch certificate: ${insertCertErr.message}` },
            500
          );
        }
      } else {
        certRow = insertedCert;
      }
    } else {
      let realScore: number | null =
        eligData?.progress_percentage !== undefined && eligData?.progress_percentage !== null
          ? Math.round(Number(eligData.progress_percentage))
          : null;

      // Prefer highest passed exam score if the course has a published exam
      const { data: courseExams } = await serviceClient
        .from('examinations')
        .select('id')
        .eq('course_id', courseId)
        .eq('is_published', true);

      if (courseExams && courseExams.length > 0) {
        const examIds = courseExams.map((e: any) => e.id);
        const { data: passedAttempts } = await serviceClient
          .from('exam_attempts')
          .select('percentage, is_passed')
          .eq('student_id', requestedStudentId)
          .in('exam_id', examIds)
          .eq('is_passed', true)
          .order('percentage', { ascending: false })
          .limit(1);

        if (passedAttempts && passedAttempts.length > 0 && passedAttempts[0].percentage !== null) {
          realScore = Math.round(Number(passedAttempts[0].percentage));
        }
      }

      const finalGrade =
        realScore !== null
          ? realScore >= 90
            ? 'A+'
            : realScore >= 80
            ? 'A'
            : realScore >= 70
            ? 'B+'
            : realScore >= 50
            ? 'B'
            : 'C'
          : null;

      const today = new Date().toISOString().split('T')[0];
      const generatedNumber = `TNV-${new Date().getFullYear()}-C${Math.floor(100000 + Math.random() * 900000)}`;

      const { data: insertedCert, error: insertCertErr } = await serviceClient
        .from('certificates')
        .insert({
          student_id: requestedStudentId,
          course_id: courseId,
          workshop_id: courseRow.workshop_id || null,
          certificate_number: generatedNumber,
          issue_date: today,
          completion_date: today,
          status: 'issued',
          issued_by: user.id,
          overall_score: realScore,
          grade: finalGrade,
          is_force_issued: false,
        })
        .select('id, certificate_number, student_id, course_id, workshop_id, batch_id, issue_date, completion_date, status, overall_score, grade, is_force_issued')
        .single();

      if (insertCertErr) {
        if (insertCertErr.code === '23505') {
          const { data: raceCert } = await serviceClient
            .from('certificates')
            .select('id, certificate_number, student_id, course_id, workshop_id, batch_id, issue_date, completion_date, status, overall_score, grade, is_force_issued')
            .eq('student_id', requestedStudentId)
            .eq('course_id', courseId)
            .is('batch_id', null)
            .maybeSingle();
          certRow = raceCert;
        } else {
          return jsonResponse(
            { success: false, error: `Failed to issue certificate: ${insertCertErr.message}` },
            500
          );
        }
      } else {
        certRow = insertedCert;
        await serviceClient
          .from('course_enrollments')
          .update({
            is_completed: true,
            progress_percentage: 100,
            completed_at: new Date().toISOString(),
          })
          .eq('student_id', requestedStudentId)
          .eq('course_id', courseId);
      }
    }
  }

  if (!certRow || certRow.status !== 'issued') {
    return jsonResponse(
      { success: false, error: `Certificate is not active (status: ${certRow?.status || 'missing'})` },
      400
    );
  }

  // Rule 3: Never auto-send if ANY successful email already exists for this certificate (any batch_key)
  if (!manualResend) {
    const { data: existingSent } = await serviceClient
      .from('certificate_email_logs')
      .select('id, provider_message_id, batch_key')
      .eq('certificate_id', certRow.id)
      .eq('status', 'sent')
      .limit(1)
      .maybeSingle();

    if (existingSent) {
      return jsonResponse({
        success: true,
        alreadySent: true,
        certificateId: certRow.id,
        certificateNumber: certRow.certificate_number,
        messageId: existingSent.provider_message_id,
        message: 'Certificate email already sent previously.',
      });
    }
  }

  const targetEmail = (
    manualResend && body.overrideToEmail ? body.overrideToEmail : studentRow.email || ''
  ).trim();
  const claimBatchKey = manualResend
    ? (body.batchKey || `resend-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`).trim()
    : 'auto-send';

  // Rule 2: Atomic claim BEFORE PDF generation / SMTP send so concurrent calls cannot both email
  let claimLogId: string | null = null;
  const nowIso = new Date().toISOString();

  const { data: claimedRow, error: claimErr } = await serviceClient
    .from('certificate_email_logs')
    .insert({
      certificate_id: certRow.id,
      batch_key: claimBatchKey,
      student_id: requestedStudentId,
      course_id: courseId,
      template_id: courseRow.certificate_template_id || null,
      recipient_email: targetEmail || 'missing-email',
      status: 'sending',
      provider: 'gmail',
      sent_by: user.id,
      updated_at: nowIso,
    })
    .select('id')
    .single();

  if (claimErr) {
    if (claimErr.code === '23505') {
      const { data: activeRow } = await serviceClient
        .from('certificate_email_logs')
        .select('id, status, updated_at, created_at, provider_message_id')
        .eq('certificate_id', certRow.id)
        .eq('batch_key', claimBatchKey)
        .in('status', ['sending', 'sent'])
        .maybeSingle();

      if (!activeRow) {
        return jsonResponse({ success: false, error: 'Could not claim certificate email lock.' }, 409);
      }

      if (activeRow.status === 'sent') {
        return jsonResponse({
          success: true,
          alreadySent: true,
          certificateId: certRow.id,
          certificateNumber: certRow.certificate_number,
          messageId: activeRow.provider_message_id,
          message: 'Certificate email already sent.',
        });
      }

      // Check whether the 'sending' claim is stale/stuck (older than STALE_CLAIM_MS)
      const claimStamp = new Date(activeRow.updated_at || activeRow.created_at).getTime();
      if (Date.now() - claimStamp < STALE_CLAIM_MS) {
        return jsonResponse({
          success: true,
          inProgress: true,
          certificateId: certRow.id,
          certificateNumber: certRow.certificate_number,
          message: 'Certificate email dispatch is already in progress.',
        });
      }

      const staleReclaimIso = new Date().toISOString();
      const { data: reclaimed } = await serviceClient
        .from('certificate_email_logs')
        .update({
          status: 'sending',
          updated_at: staleReclaimIso,
          error_message: 'Recovered stale sending claim',
          sent_by: user.id,
          recipient_email: targetEmail || 'missing-email',
        })
        .eq('id', activeRow.id)
        .eq('status', 'sending')
        .eq('updated_at', activeRow.updated_at)
        .select('id')
        .maybeSingle();

      if (!reclaimed) {
        return jsonResponse({
          success: true,
          inProgress: true,
          certificateId: certRow.id,
          certificateNumber: certRow.certificate_number,
          message: 'Concurrent worker reclaimed sending lock.',
        });
      }
      claimLogId = reclaimed.id;
    } else {
      return jsonResponse(
        { success: false, error: `Failed to claim send lock: ${claimErr.message}` },
        500
      );
    }
  } else {
    claimLogId = claimedRow.id;
  }

  const failAndReleaseClaim = async (errMsg: string, httpStatus = 500) => {
    const cleanErr = sanitizeErrorMessage(errMsg, [gmailAppPassword]);
    if (claimLogId) {
      await serviceClient
        .from('certificate_email_logs')
        .update({
          status: 'failed',
          error_message: cleanErr,
          updated_at: new Date().toISOString(),
        })
        .eq('id', claimLogId);
    }
    return jsonResponse(
      {
        success: false,
        certificateId: certRow?.id,
        certificateNumber: certRow?.certificate_number,
        error: cleanErr,
      },
      httpStatus
    );
  };

  if (!targetEmail || !EMAIL_REGEX.test(targetEmail)) {
    return await failAndReleaseClaim(
      `Invalid or missing recipient email address${targetEmail ? ` ("${targetEmail}")` : ''}.`,
      400
    );
  }

  const baseUrl = resolveDeployedBaseUrl(req.headers.get('origin'));
  if (!baseUrl) {
    return await failAndReleaseClaim(
      'Deployed site URL (SITE_URL) is not configured in Supabase Edge Function secrets.',
      400
    );
  }
  const verifyUrl = `${baseUrl}/verify-certificate/${encodeURIComponent(certRow.certificate_number)}`;

  // Resolve Default vs Uploaded Template
  let templateRow: any = null;
  if (courseRow.certificate_template_id) {
    const { data: tplData, error: tplErr } = await serviceClient
      .from('certificate_templates')
      .select('*')
      .eq('id', courseRow.certificate_template_id)
      .maybeSingle();

    if (tplErr || !tplData || !tplData.file_path) {
      return await failAndReleaseClaim(
        'Course certificate template could not be found or is missing an uploaded PNG/JPG file. Aborted without falling back to Default.',
        500
      );
    }
    templateRow = tplData;
  } else {
    const { data: defaultTpls } = await serviceClient
      .from('certificate_templates')
      .select('*')
      .is('file_path', null)
      .order('is_active', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1);
    templateRow = defaultTpls?.[0] || null;
  }

  const certSiteName = (
    Deno.env.get('SITE_NAME') ||
    (payload as any)?.siteName ||
    'TNV Workshop'
  ).trim();
  const certAcademyName = (
    Deno.env.get('CERT_ISSUER_NAME') ||
    (payload as any)?.issuerName ||
    (certSiteName === 'TNV Workshop' ? 'TNV Workshop Academy' : `${certSiteName} Academy`)
  ).trim();

  const batchDateRange =
    batchRow?.starts_on && batchRow?.ends_on
      ? formatBatchCertificateDateRange(batchRow.starts_on, batchRow.ends_on, batchRow.timezone || 'Asia/Kolkata')
      : null;
  const creditsScore =
    batchRow && body.includeCreditsScore !== false && eligData?.earned_credits !== undefined
      ? `${Number(eligData.earned_credits)} (Pass: ${Number(batchRow.pass_credits ?? 0)})`
      : null;

  const certData = {
    organizationName: certAcademyName,
    studentName: studentRow.full_name || 'Enrolled Student',
    collegeName: studentRow.college_name || certAcademyName,
    department: studentRow.department || '',
    workshopTitle: courseRow.title || 'Technical Workshop Program',
    certificateNumber: certRow.certificate_number,
    completionDate: certRow.completion_date || certRow.issue_date,
    issueDate: certRow.issue_date,
    place: courseRow.place || null,
    batchName: batchRow?.name || null,
    batchDateRange,
    creditsScore,
    overallScore: certRow.overall_score,
    grade: certRow.grade,
    isForceIssued: Boolean(certRow.is_force_issued),
    layout: normalizeCertificateLayout(templateRow?.layout),
    badgeTitle: templateRow?.badge_title || CERTIFICATE_DEFAULT_BADGE_TITLE,
    signatoryName: templateRow?.signatory_name || CERTIFICATE_DEFAULT_SIGNATORY_NAME,
    signatoryTitle: templateRow?.signatory_title || CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
    signatureImageUrl: templateRow?.signature_image_url || null,
  };

  // Rule 5: Block unrenderable characters (e.g., Tamil) before generating or sending a broken PDF
  const charCheck = validatePdfRenderableCharacters(certData);
  if (!charCheck.valid) {
    return await failAndReleaseClaim(
      charCheck.message || 'Certificate contains characters unsupported by PDF fonts.',
      422
    );
  }

  // Generate PDF via the single shared drawing functions
  let pdfBytes: Uint8Array;
  try {
    if (courseRow.certificate_template_id && templateRow?.file_path) {
      const tplImg = await fetchImageAsTypedPayload(templateRow.file_path);
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [CERTIFICATE_BASE_DIMENSIONS.pageWidthMm, CERTIFICATE_BASE_DIMENSIONS.pageHeightMm],
        compress: true,
      });
      drawUploadedTemplateCertificateToPdfDoc(doc, certData, {
        dataOrBytes: tplImg.bytes,
        format: tplImg.format,
      });
      pdfBytes = new Uint8Array(doc.output('arraybuffer'));
    } else {
      const [logoDataUrl, signatureDataUrl] = await Promise.all([
        tryFetchDataUrl(`${baseUrl}/brand/logo-mark.png`).then((u) =>
          u ? u : tryFetchDataUrl(`${baseUrl}/tnv-logo.png`)
        ),
        templateRow?.signature_image_url
          ? tryFetchDataUrl(templateRow.signature_image_url)
          : Promise.resolve(null),
      ]);
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });
      drawDefaultCertificateToPdfDoc(doc, certData, { logoDataUrl, signatureDataUrl });
      pdfBytes = new Uint8Array(doc.output('arraybuffer'));
    }
  } catch (pdfErr: any) {
    return await failAndReleaseClaim(
      pdfErr?.message || 'Failed to render certificate PDF on server.',
      500
    );
  }

  const pdfBase64 = uint8ToBase64(pdfBytes);

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;">
      <div style="border-bottom: 2px solid #15803d; padding-bottom: 16px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #15803d; font-size: 20px;">${escapeHtml(certAcademyName)}</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em;">Official Certificate Credential</p>
      </div>
      <p style="font-size: 15px; line-height: 1.6;">Dear <strong>${escapeHtml(certData.studentName)}</strong>,</p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        Congratulations! Your verified Certificate of Completion for <strong>${escapeHtml(certData.workshopTitle)}</strong> has been issued and is attached to this email as a PDF.
      </p>
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 14px 16px; margin: 20px 0; font-size: 13px;">
        <div><strong>Certificate ID:</strong> <span style="font-family: monospace;">${escapeHtml(certData.certificateNumber)}</span></div>
        <div style="margin-top: 4px;"><strong>Issue Date:</strong> ${escapeHtml(certData.issueDate)}</div>
      </div>
      <p style="margin: 22px 0;">
        <a href="${escapeHtml(verifyUrl)}" style="display: inline-block; background: #15803d; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 13px; padding: 10px 18px; border-radius: 10px;">
          Verify Certificate Online
        </a>
      </p>
      <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 14px;">
        Verification Link: <a href="${escapeHtml(verifyUrl)}" style="color: #15803d;">${escapeHtml(verifyUrl)}</a>
      </p>
    </div>
  `;

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: gmailUser,
        pass: gmailAppPassword,
      },
    });

    const info = await transporter.sendMail({
      from: {
        name: certAcademyName,
        address: gmailUser,
      },
      to: targetEmail,
      subject: `Your Certificate for ${certData.workshopTitle} (${certData.certificateNumber})`,
      html,
      attachments: [
        {
          filename: `TNV-Certificate-${certData.certificateNumber}.pdf`,
          content: pdfBase64,
          encoding: 'base64',
          contentType: 'application/pdf',
        },
      ],
    });

    const sentAtIso = new Date().toISOString();
    const messageId = info?.messageId || null;
    if (claimLogId) {
      await serviceClient
        .from('certificate_email_logs')
        .update({
          status: 'sent',
          provider_message_id: messageId,
          error_message: null,
          sent_at: sentAtIso,
          updated_at: sentAtIso,
        })
        .eq('id', claimLogId);
    }

    return jsonResponse({
      success: true,
      alreadySent: false,
      certificateId: certRow.id,
      certificateNumber: certRow.certificate_number,
      messageId,
      message: 'Certificate issued and emailed via Gmail SMTP.',
    });
  } catch (smtpErr: any) {
    return await failAndReleaseClaim(
      smtpErr?.message || 'Gmail SMTP delivery failed',
      502
    );
  }
});
