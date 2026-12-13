-- ==============================================================================
-- Migration: 20240101000024_verify_certificate_template_fields.sql
-- Purpose  : Enrich public verify_certificate_public() RPC with course's
--            selected certificate template fields (signatory, title, badge,
--            layout, signature image) and student affiliation using LEFT JOINs,
--            without modifying any existing certificate records or IDs.
-- Safe to re-run: CREATE OR REPLACE FUNCTION + GRANT EXECUTE.
-- ==============================================================================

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
        'layout', COALESCE(ct.layout, v_fallback_template.layout, 'classic')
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
