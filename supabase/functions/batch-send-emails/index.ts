// Supabase Edge Function: batch-send-emails
// Background worker invoked by pg_cron (via net.http_post) or manually with service_role key.
// Claims due queued emails from batch_email_outbox using FOR UPDATE SKIP LOCKED,
// sends them over Gmail SMTP (port 465 SSL), and updates retry/backoff state.
//
// Secrets required (set via `supabase secrets set`):
//   GMAIL_USER=your-account@gmail.com
//   GMAIL_APP_PASSWORD=your-16-char-app-password
//   SITE_NAME=TNV Workshop (optional display name for From header)
// Built-in Supabase env vars:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import nodemailer from 'npm:nodemailer@6.9.10';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface OutboxRow {
  id: string;
  to_email: string;
  subject: string;
  body: string;
  html_body?: string | null;
  status: 'queued' | 'sending' | 'sent' | 'failed';
  attempts: number;
  max_attempts: number;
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
  return clean.slice(0, 450);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const gmailUser = (Deno.env.get('GMAIL_USER') ?? '').trim();
  const gmailAppPassword = (Deno.env.get('GMAIL_APP_PASSWORD') ?? '').trim();
  const siteName = (Deno.env.get('SITE_NAME') ?? 'TNV Workshop').trim() || 'TNV Workshop';

  if (!supabaseUrl || !supabaseServiceKey) {
    return jsonResponse(
      { success: false, error: 'Supabase runtime environment variables are not configured' },
      500
    );
  }

  // Authorize caller: only internal cron or trusted admin holding service_role key
  const authHeader = req.headers.get('Authorization') || '';
  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!bearerToken || bearerToken !== supabaseServiceKey) {
    return jsonResponse({ success: false, error: 'Unauthorized: service_role token required' }, 401);
  }

  if (!gmailUser || !gmailAppPassword) {
    return jsonResponse(
      {
        success: false,
        error: 'Gmail SMTP secrets (GMAIL_USER / GMAIL_APP_PASSWORD) are not configured',
      },
      500
    );
  }

  let limit = 15;
  try {
    const rawBody = await req.json();
    if (rawBody && typeof rawBody.limit === 'number' && Number.isFinite(rawBody.limit)) {
      limit = Math.max(1, Math.min(25, Math.floor(rawBody.limit)));
    }
  } catch {
    // Empty/non-JSON body uses default batch chunk limit
  }

  const serviceClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: claimedRows, error: claimErr } = await serviceClient.rpc(
    'claim_batch_email_outbox',
    { p_limit: limit }
  );

  if (claimErr) {
    return jsonResponse(
      { success: false, error: sanitizeErrorMessage(claimErr.message, [supabaseServiceKey]) },
      500
    );
  }

  const rows: OutboxRow[] = Array.isArray(claimedRows) ? claimedRows : [];
  if (rows.length === 0) {
    return jsonResponse({
      success: true,
      claimed: 0,
      sent: 0,
      failed: 0,
      message: 'No due emails in batch_email_outbox',
    });
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  let sentCount = 0;
  let failedCount = 0;
  const results: Array<{ id: string; to: string; status: 'sent' | 'failed' | 'requeued'; error?: string }> = [];

  for (const row of rows) {
    const toEmail = (row.to_email || '').trim();
    if (!toEmail || !EMAIL_REGEX.test(toEmail)) {
      const errMsg = `Invalid recipient email: "${toEmail}"`;
      const { data: completed } = await serviceClient.rpc('complete_batch_email_outbox', {
        p_id: row.id,
        p_success: false,
        p_error: errMsg,
      });
      failedCount += 1;
      results.push({
        id: row.id,
        to: toEmail,
        status: completed?.status === 'queued' ? 'requeued' : 'failed',
        error: errMsg,
      });
      continue;
    }

    const textBody = row.body || '';
    const htmlBody =
      row.html_body && row.html_body.trim()
        ? row.html_body
        : `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;color:#0f172a;">
            <div style="border-bottom:2px solid #1b6b3a;padding-bottom:12px;margin-bottom:16px;">
              <strong style="color:#1b6b3a;font-size:17px;">${escapeHtml(siteName)}</strong>
            </div>
            <p style="font-size:14px;line-height:1.65;white-space:pre-line;margin:0;">${escapeHtml(textBody)}</p>
          </div>`;

    try {
      await transporter.sendMail({
        from: {
          name: siteName,
          address: gmailUser,
        },
        to: toEmail,
        subject: row.subject || `${siteName} Cohort Update`,
        text: textBody,
        html: htmlBody,
      });

      await serviceClient.rpc('complete_batch_email_outbox', {
        p_id: row.id,
        p_success: true,
        p_error: null,
      });

      sentCount += 1;
      results.push({ id: row.id, to: toEmail, status: 'sent' });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'SMTP delivery error';
      const safeErr = sanitizeErrorMessage(rawMsg, [gmailAppPassword, supabaseServiceKey]);
      const { data: completed } = await serviceClient.rpc('complete_batch_email_outbox', {
        p_id: row.id,
        p_success: false,
        p_error: safeErr,
      });

      failedCount += 1;
      results.push({
        id: row.id,
        to: toEmail,
        status: completed?.status === 'queued' ? 'requeued' : 'failed',
        error: safeErr,
      });
    }
  }

  return jsonResponse({
    success: true,
    claimed: rows.length,
    sent: sentCount,
    failed: failedCount,
    results,
  });
});
