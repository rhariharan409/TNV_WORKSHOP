-- ==============================================================================
-- Migration: 20240101000037_cleanup_orphaned_course_certificate_templates.sql
-- Purpose  :
--   1. Clear any orphaned courses.certificate_template_id values whose template
--      row no longer exists in public.certificate_templates (so existing issued
--      certificates revert cleanly instead of failing lookup).
--   2. Ensure the foreign key on courses(certificate_template_id) uses
--      ON DELETE SET NULL if the column was added manually without it.
-- Safe to re-run.
-- ==============================================================================

UPDATE public.courses c
SET
    certificate_template_id = NULL,
    updated_at = NOW()
WHERE c.certificate_template_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1
      FROM public.certificate_templates ct
      WHERE ct.id = c.certificate_template_id
  );

DO $$
DECLARE
    v_conname TEXT;
    v_has_set_null BOOLEAN := FALSE;
BEGIN
    SELECT c.conname, (c.confdeltype = 'n')
    INTO v_conname, v_has_set_null
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY (c.conkey)
    WHERE n.nspname = 'public'
      AND t.relname = 'courses'
      AND c.contype = 'f'
      AND a.attname = 'certificate_template_id'
    LIMIT 1;

    IF v_conname IS NOT NULL AND NOT v_has_set_null THEN
        EXECUTE format('ALTER TABLE public.courses DROP CONSTRAINT %I', v_conname);
        v_conname := NULL;
    END IF;

    IF v_conname IS NULL THEN
        ALTER TABLE public.courses
            ADD CONSTRAINT courses_certificate_template_id_fkey
            FOREIGN KEY (certificate_template_id)
            REFERENCES public.certificate_templates(id)
            ON DELETE SET NULL;
    END IF;
END $$;
