-- ==============================================================================
-- Migration: 20240101000033_course_place_and_auto_cert_email.sql
-- Purpose  :
--   1. Add optional courses.place column.
--   2. Update verify_certificate_public(p_certificate_number TEXT) to return place
--      and file_path strictly from co.certificate_template_id (NULL for Default).
--   3. Allow 'sending' claim status on certificate_email_logs and cover both
--      'sending' and 'sent' in unique_cert_email_sent_batch.
-- Safe to re-run.
-- ==============================================================================

ALTER TABLE public.courses
    ADD COLUMN IF NOT EXISTS place TEXT NULL;

CREATE OR REPLACE FUNCTION public.verify_certificate_public(
    p_certificate_number TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_result JSONB;
    v_fallback_template RECORD;
BEGIN
    SELECT
        signatory_name,
        signatory_title,
        signature_image_url,
        badge_title,
        layout
    INTO v_fallback_template
    FROM public.certificate_templates
    WHERE is_active = TRUE
    ORDER BY created_at DESC
    LIMIT 1;

    SELECT jsonb_build_object(
        'certificate_number', c.certificate_number,
        'student_name', p.full_name,
        'college_name', p.college_name,
        'department', p.department,
        'workshop_title', COALESCE(co.title, w.title),
        'course_title', co.title,
        'place', co.place,
        'issue_date', c.issue_date,
        'completion_date', c.completion_date,
        'status', c.status,
        'is_valid', (c.status = 'issued'),
        'revoked_reason', CASE WHEN c.status = 'revoked' THEN c.revoked_reason ELSE NULL END,
        'overall_score', c.overall_score,
        'grade', c.grade,
        'is_force_issued', COALESCE(c.is_force_issued, FALSE),
        'signatory_name', COALESCE(ct.signatory_name, v_fallback_template.signatory_name),
        'signatory_title', COALESCE(ct.signatory_title, v_fallback_template.signatory_title),
        'signature_image_url', COALESCE(ct.signature_image_url, v_fallback_template.signature_image_url),
        'badge_title', COALESCE(ct.badge_title, v_fallback_template.badge_title),
        'layout', COALESCE(ct.layout, v_fallback_template.layout, 'classic'),
        'file_path', CASE
            WHEN ct.id IS NOT NULL THEN ct.file_path
            ELSE NULL
        END,
        'field_layout', NULL
    ) INTO v_result
    FROM public.certificates c
    JOIN public.profiles p ON p.id = c.student_id
    LEFT JOIN public.workshops w ON w.id = c.workshop_id
    LEFT JOIN public.courses co ON co.id = c.course_id
    LEFT JOIN public.certificate_templates ct ON ct.id = co.certificate_template_id
    WHERE c.certificate_number = p_certificate_number;

    RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_certificate_public(TEXT) TO anon, authenticated;

-- Allow 'sending' status in certificate_email_logs for claim-before-send locking
DO $$
DECLARE
    v_conname TEXT;
BEGIN
    SELECT c.conname INTO v_conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'certificate_email_logs'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%status%';

    IF v_conname IS NOT NULL THEN
        EXECUTE format('ALTER TABLE public.certificate_email_logs DROP CONSTRAINT %I', v_conname);
    END IF;
END $$;

ALTER TABLE public.certificate_email_logs
    DROP CONSTRAINT IF EXISTS certificate_email_logs_status_check;

ALTER TABLE public.certificate_email_logs
    ADD CONSTRAINT certificate_email_logs_status_check
    CHECK (status IN ('sending', 'sent', 'failed'));

-- Atomic claim lock: only one 'sending' or 'sent' row allowed per (certificate_id, batch_key)
DROP INDEX IF EXISTS public.unique_cert_email_sent_batch;
CREATE UNIQUE INDEX IF NOT EXISTS unique_cert_email_sent_batch
    ON public.certificate_email_logs (certificate_id, batch_key)
    WHERE status IN ('sending', 'sent');

CREATE INDEX IF NOT EXISTS idx_cert_email_logs_cert_status
    ON public.certificate_email_logs (certificate_id, status, updated_at DESC);
