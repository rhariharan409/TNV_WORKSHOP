// Supabase Edge Function: send-certificate-email
// Sends a student's verified certificate PDF via Gmail SMTP (port 465 SSL) using server-side secrets.
// Secrets required (set via `supabase secrets set`):
//   GMAIL_USER=your-account@gmail.com
//   GMAIL_APP_PASSWORD=your-16-char-app-password
//   SITE_URL=https://your-deployed-site.vercel.app
// Built-in Supabase env vars:
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import nodemailer from 'npm:nodemailer@6.9.10';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SendCertificateEmailBody {
  batchKey?: string;
  certificateId?: string;
  certificateNumber?: string;
  studentId?: string;
  courseId?: string | null;
  templateId?: string | null;
  toEmail?: string;
  studentName?: string;
  courseTitle?: string;
  issueDate?: string;
  pdfBase64?: string;
  verifyUrl?: string;
  simulateFailure?: boolean;
  siteName?: string;
  issuerName?: string;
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
  let clean = rawMessage || 'Email delivery failed';
  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      clean = clean.split(secret).join('[REDACTED]');
    }
  }
  return clean.slice(0, 400);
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

function resolveDeployedVerifyUrl(
  certificateNumber: string,
  payloadVerifyUrl: string | undefined,
  requestOrigin: string | null
): string | null {
  const path = `/verify-certificate/${encodeURIComponent(certificateNumber)}`;

  const secretBaseCandidates = [
    Deno.env.get('SITE_URL'),
    Deno.env.get('APP_BASE_URL'),
    Deno.env.get('PUBLIC_SITE_URL'),
    Deno.env.get('DEPLOYED_SITE_URL'),
  ];

  for (const candidate of secretBaseCandidates) {
    const trimmed = (candidate || '').trim();
    if (trimmed && /^https?:\/\//i.test(trimmed) && !isLocalhostUrl(trimmed)) {
      return `${trimmed.replace(/\/+$/, '')}${path}`;
    }
  }

  const trimmedPayloadUrl = (payloadVerifyUrl || '').trim();
  if (
    trimmedPayloadUrl &&
    /^https?:\/\//i.test(trimmedPayloadUrl) &&
    !isLocalhostUrl(trimmedPayloadUrl)
  ) {
    return trimmedPayloadUrl;
  }

  const trimmedOrigin = (requestOrigin || '').trim();
  if (trimmedOrigin && /^https?:\/\//i.test(trimmedOrigin) && !isLocalhostUrl(trimmedOrigin)) {
    return `${trimmedOrigin.replace(/\/+$/, '')}${path}`;
  }

  return null;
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
    return jsonResponse(
      { success: false, error: 'Supabase runtime environment variables are not configured' },
      500
    );
  }

  if (!gmailUser || !gmailAppPassword) {
    return jsonResponse(
      {
        success: false,
        error:
          'GMAIL_USER and GMAIL_APP_PASSWORD secrets are not configured in Supabase Edge Function secrets',
      },
      500
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ success: false, error: 'Missing Authorization header' }, 401);
  }

  // Verify caller JWT
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ success: false, error: 'Invalid or expired authentication token' }, 401);
  }

  const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

  // Verify caller role & course scope
  const { data: callerProfile, error: profileErr } = await serviceClient
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileErr || !callerProfile) {
    return jsonResponse({ success: false, error: 'Caller profile not found' }, 403);
  }

  const allowedRoles = new Set(['admin', 'super_admin', 'master_admin']);
  if (!allowedRoles.has(String(callerProfile.role))) {
    return jsonResponse(
      { success: false, error: 'Forbidden: Only admins can dispatch certificate emails' },
      403
    );
  }

  let payload: SendCertificateEmailBody;
  try {
    payload = (await req.json()) as SendCertificateEmailBody;
  } catch {
    return jsonResponse({ success: false, error: 'Invalid JSON request body' }, 400);
  }

  const certificateId = (payload.certificateId || '').trim();
  const certificateNumber = (payload.certificateNumber || '').trim();
  const studentId = (payload.studentId || '').trim();
  const courseId = payload.courseId ? String(payload.courseId).trim() : null;
  const templateId = payload.templateId ? String(payload.templateId).trim() : null;
  const batchKey = (payload.batchKey || `single-${certificateId || certificateNumber}`).trim();
  const toEmail = (payload.toEmail || '').trim();
  const siteName = (
    Deno.env.get('SITE_NAME') ||
    payload.siteName ||
    'TNV Workshop'
  ).trim();
  const issuerDisplayName = (
    Deno.env.get('CERT_ISSUER_NAME') ||
    payload.issuerName ||
    (siteName === 'TNV Workshop' ? 'TNV Workshop Academy' : `${siteName} Academy`)
  ).trim();
  const studentName = (payload.studentName || 'Student').trim().slice(0, 160);
  const courseTitle = (payload.courseTitle || `${siteName} Course`).trim().slice(0, 200);
  const issueDate = (payload.issueDate || new Date().toISOString().split('T')[0]).trim();
  const rawPdfBase64 = (payload.pdfBase64 || '').trim();
  const cleanPdfBase64 = rawPdfBase64.replace(/^data:[^;]+;base64,/i, '');

  if (callerProfile.role === 'admin' && courseId) {
    const { data: assignedRow } = await serviceClient
      .from('course_admins')
      .select('id')
      .eq('course_id', courseId)
      .eq('admin_id', user.id)
      .maybeSingle();

    if (!assignedRow) {
      return jsonResponse(
        { success: false, error: 'Forbidden: You are not assigned to this course' },
        403
      );
    }
  }

  const logEmailAttempt = async (
    status: 'sent' | 'failed',
    details: { providerMessageId?: string | null; errorMessage?: string | null }
  ) => {
    if (!certificateId || !studentId) return;
    try {
      await serviceClient.from('certificate_email_logs').insert({
        certificate_id: certificateId,
        batch_key: batchKey,
        student_id: studentId,
        course_id: courseId,
        template_id: templateId,
        recipient_email: toEmail || 'invalid',
        status,
        provider: 'gmail',
        provider_message_id: details.providerMessageId || null,
        error_message: details.errorMessage || null,
        sent_by: user.id,
        sent_at: status === 'sent' ? new Date().toISOString() : null,
      });
    } catch {
      // Non-fatal if migration 000025 is not yet applied or unique constraint tripped
    }
  };

  if (!toEmail || !EMAIL_REGEX.test(toEmail)) {
    const msg = `Invalid or missing email address${toEmail ? ` ("${toEmail}")` : ''}`;
    await logEmailAttempt('failed', { errorMessage: msg });
    return jsonResponse({ success: false, error: msg }, 400);
  }

  if (!certificateNumber) {
    return jsonResponse({ success: false, error: 'Certificate number is required' }, 400);
  }

  if (!cleanPdfBase64 || cleanPdfBase64.length < 100) {
    const msg = 'Generated PDF attachment is missing or empty';
    await logEmailAttempt('failed', { errorMessage: msg });
    return jsonResponse({ success: false, error: msg }, 400);
  }

  // Server-side verification: ensure certificate exists as issued and meets eligibility unless force-issued
  if (certificateId) {
    try {
      const { data: certRow } = await serviceClient
        .from('certificates')
        .select('id, status, student_id, course_id, is_force_issued')
        .eq('id', certificateId)
        .maybeSingle();

      if (certRow) {
        if (certRow.status !== 'issued') {
          const msg = `Cannot email certificate with status "${certRow.status}"`;
          await logEmailAttempt('failed', { errorMessage: msg });
          return jsonResponse({ success: false, error: msg }, 400);
        }

        if (certRow.course_id && certRow.student_id && !certRow.is_force_issued) {
          const { data: eligData, error: eligErr } = await serviceClient.rpc(
            'check_course_certificate_eligibility',
            {
              p_student_id: certRow.student_id,
              p_course_id: certRow.course_id,
            }
          );
          if (!eligErr && eligData && eligData.is_eligible === false) {
            const msg =
              eligData.reason ||
              eligData.status_label ||
              'Student is not eligible to receive this certificate';
            await logEmailAttempt('failed', { errorMessage: msg });
            return jsonResponse({ success: false, error: msg }, 403);
          }
        }
      }
    } catch {
      // Non-fatal if RPC unavailable in older schema
    }
  }

  // Idempotency check: prevent duplicate email for same (certificate_id, batch_key)
  if (certificateId && batchKey) {
    try {
      const { data: alreadySent } = await serviceClient
        .from('certificate_email_logs')
        .select('id, provider_message_id, sent_at')
        .eq('certificate_id', certificateId)
        .eq('batch_key', batchKey)
        .eq('status', 'sent')
        .maybeSingle();

      if (alreadySent) {
        return jsonResponse({
          success: true,
          alreadySent: true,
          messageId: alreadySent.provider_message_id,
          message: 'Already sent in this batch (duplicate prevented)',
        });
      }
    } catch {
      // Proceed cleanly if logs table not yet migrated
    }
  }

  // Simulated send failure hook for QA testing
  if (payload.simulateFailure === true) {
    const simError = 'Simulated Gmail SMTP failure (test mode)';
    await logEmailAttempt('failed', { errorMessage: simError });
    return jsonResponse({ success: false, error: simError }, 502);
  }

  const verifyUrl = resolveDeployedVerifyUrl(
    certificateNumber,
    payload.verifyUrl,
    req.headers.get('origin')
  );

  if (!verifyUrl) {
    const urlError =
      'Deployed site URL is not configured for certificate verification links (localhost links are blocked). Set the SITE_URL Supabase secret or send from the deployed site.';
    await logEmailAttempt('failed', { errorMessage: urlError });
    return jsonResponse({ success: false, error: urlError }, 400);
  }

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;">
      <div style="border-bottom: 2px solid #15803d; padding-bottom: 16px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #15803d; font-size: 20px;">${escapeHtml(issuerDisplayName)}</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em;">Official Certificate Credential</p>
      </div>
      <p style="font-size: 15px; line-height: 1.6;">Dear <strong>${escapeHtml(studentName)}</strong>,</p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        Congratulations! Your verified Certificate of Completion for <strong>${escapeHtml(courseTitle)}</strong> has been issued and is attached to this email as a PDF.
      </p>
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 14px 16px; margin: 20px 0; font-size: 13px;">
        <div><strong>Certificate ID:</strong> <span style="font-family: monospace;">${escapeHtml(certificateNumber)}</span></div>
        <div style="margin-top: 4px;"><strong>Issue Date:</strong> ${escapeHtml(issueDate)}</div>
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

  const textBody = [
    `Dear ${studentName},`,
    '',
    `Congratulations! Your verified Certificate of Completion for "${courseTitle}" has been issued and is attached as a PDF.`,
    '',
    `Certificate ID: ${certificateNumber}`,
    `Issue Date: ${issueDate}`,
    `Verify Online: ${verifyUrl}`,
    '',
    issuerDisplayName,
  ].join('\n');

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
        name: issuerDisplayName,
        address: gmailUser,
      },
      to: toEmail,
      subject: `Your Certificate for ${courseTitle} (${certificateNumber})`,
      html,
      text: textBody,
      attachments: [
        {
          filename: `TNV-Certificate-${certificateNumber}.pdf`,
          content: cleanPdfBase64,
          encoding: 'base64',
          contentType: 'application/pdf',
        },
      ],
    });

    const messageId = info?.messageId || null;
    await logEmailAttempt('sent', { providerMessageId: messageId });
    return jsonResponse({
      success: true,
      provider: 'gmail',
      messageId,
      alreadySent: false,
      message: 'Certificate email sent via Gmail SMTP',
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Gmail SMTP delivery failed';
    const errMsg = sanitizeErrorMessage(rawMsg, [gmailAppPassword]);
    await logEmailAttempt('failed', { errorMessage: errMsg });
    return jsonResponse({ success: false, error: errMsg }, 502);
  }
});
