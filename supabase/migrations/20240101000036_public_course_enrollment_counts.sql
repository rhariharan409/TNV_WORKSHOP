-- ==============================================================================
-- TNV WORKSHOP — LANDING PAGE PUBLIC COURSE ENROLLMENT COUNTS RPC
-- Migration: 20240101000036_public_course_enrollment_counts.sql
-- Additive-only: returns ONLY (course_id, enrolled_count) for published,
-- non-draft, non-archived courses. Never returns any student rows or PII.
-- ==============================================================================

DROP FUNCTION IF EXISTS public.get_public_course_enrollment_counts();

CREATE OR REPLACE FUNCTION public.get_public_course_enrollment_counts()
RETURNS TABLE (
    course_id UUID,
    enrolled_count INT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        c.id AS course_id,
        COUNT(ce.id)::INT AS enrolled_count
    FROM public.courses c
    LEFT JOIN public.course_enrollments ce
        ON ce.course_id = c.id
        AND COALESCE(LOWER(ce.status::text), 'active') NOT IN ('rejected', 'cancelled')
    WHERE
        c.is_published = TRUE
        AND COALESCE(LOWER(c.status), 'published') NOT IN ('draft', 'archived')
    GROUP BY c.id;
$$;

REVOKE ALL ON FUNCTION public.get_public_course_enrollment_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_course_enrollment_counts() TO anon, authenticated;
