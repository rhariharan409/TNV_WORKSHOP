-- ==============================================================================
-- TNV WORKSHOP — PUBLIC COURSE BOOK STATS (SAFE ANON AGGREGATE RPCS)
-- Migration: 20240101000035_public_course_book_stats.sql
-- Additive-only: exposes ONLY aggregate enrollment counts and published module
-- titles/session counts for published non-draft/non-archived courses.
-- Never exposes student rows, unpublished courses, or unpublished modules.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_public_course_enrollment_counts()
RETURNS TABLE (
    course_id UUID,
    enrolled_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        c.id AS course_id,
        COUNT(ce.id)::BIGINT AS enrolled_count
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

CREATE OR REPLACE FUNCTION public.get_public_course_book_modules(
    p_course_ids UUID[] DEFAULT NULL
)
RETURNS TABLE (
    course_id UUID,
    module_id UUID,
    module_title TEXT,
    order_index INT,
    session_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        m.course_id,
        m.id AS module_id,
        m.title AS module_title,
        m.order_index,
        COUNT(s.id)::BIGINT AS session_count
    FROM public.modules m
    INNER JOIN public.courses c
        ON c.id = m.course_id
    LEFT JOIN public.sessions s
        ON s.module_id = m.id
        AND s.is_published = TRUE
    WHERE
        c.is_published = TRUE
        AND COALESCE(LOWER(c.status), 'published') NOT IN ('draft', 'archived')
        AND m.is_published = TRUE
        AND (p_course_ids IS NULL OR m.course_id = ANY(p_course_ids))
    GROUP BY m.course_id, m.id, m.title, m.order_index
    ORDER BY m.course_id, m.order_index ASC, m.created_at ASC;
$$;

REVOKE ALL ON FUNCTION public.get_public_course_book_modules(UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_course_book_modules(UUID[]) TO anon, authenticated;
