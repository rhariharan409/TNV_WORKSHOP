-- ==============================================================================
-- Migration: 20240101000025_bulk_certificate_email_logs.sql
-- Purpose  : Track per-certificate bulk email dispatches with idempotency
--            (prevents duplicate emails for the same batch/certificate on retry)
--            and scoped admin read visibility.
-- Safe to re-run: Uses IF NOT EXISTS, DROP POLICY IF EXISTS, DROP INDEX IF EXISTS.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.certificate_email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID NOT NULL REFERENCES public.certificates(id) ON DELETE CASCADE,
    batch_key TEXT NOT NULL,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    template_id UUID REFERENCES public.certificate_templates(id) ON DELETE SET NULL,
    recipient_email TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
    provider TEXT NOT NULL DEFAULT 'resend',
    provider_message_id TEXT,
    error_message TEXT,
    sent_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP INDEX IF EXISTS public.idx_certificate_email_logs_batch;
CREATE INDEX IF NOT EXISTS idx_certificate_email_logs_batch
    ON public.certificate_email_logs (batch_key, status);

DROP INDEX IF EXISTS public.idx_certificate_email_logs_cert;
CREATE INDEX IF NOT EXISTS idx_certificate_email_logs_cert
    ON public.certificate_email_logs (certificate_id, created_at DESC);

-- Idempotency guard: only one successful 'sent' email per (certificate_id, batch_key)
DROP INDEX IF EXISTS public.unique_cert_email_sent_batch;
CREATE UNIQUE INDEX IF NOT EXISTS unique_cert_email_sent_batch
    ON public.certificate_email_logs (certificate_id, batch_key)
    WHERE status = 'sent';

ALTER TABLE public.certificate_email_logs ENABLE ROW LEVEL SECURITY;

-- Scoped staff SELECT only; Edge Function (service role) performs verified inserts/updates
DROP POLICY IF EXISTS "Scoped admins view certificate email logs" ON public.certificate_email_logs;
CREATE POLICY "Scoped admins view certificate email logs"
    ON public.certificate_email_logs FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR (course_id IS NOT NULL AND public.is_assigned_admin(course_id))
    );
