// Supabase Edge Function: send-certificate-email
// Sends a student's verified certificate PDF via Resend using server-side secrets.
// Secrets required (set via `supabase secrets set`):
//   RESEND_API_KEY=<re_...>
//   CERTIFICATE_FROM_EMAIL="TNV Workshop Academy <certificates@yourdomain.com>"
// Built-in Supabase env vars:
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const resendApiKey = Deno.env.get('RESEND_API_KEY') ?? '';
  const fromEmail =
    Deno.env.get('CERTIFICATE_FROM_EMAIL')?.trim() ||
    'TNV Workshop Academy <onboarding@resend.dev>';

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse(
      { success: false, error: 'Supabase runtime environment variables are not configured' },
      500
    );
  }

  if (!resendApiKey) {
    return jsonResponse(
      {
        success: false,
        error: 'RESEND_API_KEY secret is not configured in Supabase Edge Function secrets',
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
  const studentName = (payload.studentName || 'Student').trim().slice(0, 160);
  const courseTitle = (payload.courseTitle || 'TNV Workshop Course').trim().slice(0, 200);
  const issueDate = (payload.issueDate || new Date().toISOString().split('T')[0]).trim();
  const pdfBase64 = (payload.pdfBase64 || '').trim();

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
        provider: 'resend',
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

  if (!pdfBase64 || pdfBase64.length < 100) {
    const msg = 'Generated PDF attachment is missing or empty';
    await logEmailAttempt('failed', { errorMessage: msg });
    return jsonResponse({ success: false, error: msg }, 400);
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
    const simError = 'Simulated email provider failure (test mode)';
    await logEmailAttempt('failed', { errorMessage: simError });
    return jsonResponse({ success: false, error: simError }, 502);
  }

  const origin = req.headers.get('origin') || Deno.env.get('APP_BASE_URL') || '';
  const verifyUrl =
    payload.verifyUrl && /^https?:\/\//i.test(payload.verifyUrl)
      ? payload.verifyUrl
      : origin
      ? `${origin.replace(/\/$/, '')}/verify-certificate/${encodeURIComponent(certificateNumber)}`
      : `/verify-certificate/${encodeURIComponent(certificateNumber)}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;">
      <div style="border-bottom: 2px solid #15803d; padding-bottom: 16px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #15803d; font-size: 20px;">TNV Workshop Academy</h2>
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
    'TNV Workshop Academy',
  ].join('\n');

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `Your Certificate for ${courseTitle} (${certificateNumber})`,
        html,
        text: textBody,
        attachments: [
          {
            filename: `TNV-Certificate-${certificateNumber}.pdf`,
            content: pdfBase64,
          },
        ],
      }),
    });

    const resendJson = (await resendRes.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      error?: string;
    };

    if (!resendRes.ok) {
      const errMsg =
        resendJson.message ||
        resendJson.error ||
        `Resend API rejected request (HTTP ${resendRes.status})`;
      await logEmailAttempt('failed', { errorMessage: errMsg });
      return jsonResponse({ success: false, error: errMsg }, 502);
    }

    await logEmailAttempt('sent', { providerMessageId: resendJson.id || null });
    return jsonResponse({
      success: true,
      messageId: resendJson.id || null,
      alreadySent: false,
      message: 'Certificate email sent',
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Network error calling email provider';
    await logEmailAttempt('failed', { errorMessage: errMsg });
    return jsonResponse({ success: false, error: errMsg }, 502);
  }
});
