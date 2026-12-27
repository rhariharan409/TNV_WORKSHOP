-- ==============================================================================
-- Migration: 20240101000038_multilang_translations.sql
-- Purpose  :
--   1. Add translations JSONB column to courses, modules, sessions,
--      examinations, exam_questions, and quiz_questions so admins can author
--      content in English, Tamil, Telugu, Malayalam, and Hindi.
--   2. Update get_public_course_book_modules and get_student_quiz_questions to
--      return translations while preserving answer security.
--   3. Add get_exam_question_translations(p_attempt_id) RPC so students taking
--      an exam receive translated prompts/options without exposing answer keys.
-- Safe to re-run.
-- ==============================================================================

ALTER TABLE public.courses
    ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.modules
    ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.sessions
    ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.examinations
    ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.exam_questions
    ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.quiz_questions
    ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Keep Course Book module summary RPC returning module translations too
DROP FUNCTION IF EXISTS public.get_public_course_book_modules(UUID[]);

CREATE FUNCTION public.get_public_course_book_modules(
    p_course_ids UUID[] DEFAULT NULL
)
RETURNS TABLE (
    course_id UUID,
    module_id UUID,
    module_title TEXT,
    order_index INT,
    session_count BIGINT,
    translations JSONB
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
        COUNT(s.id)::BIGINT AS session_count,
        COALESCE(m.translations, '{}'::jsonb) AS translations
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
    GROUP BY m.course_id, m.id, m.title, m.order_index, m.translations
    ORDER BY m.course_id, m.order_index ASC, m.created_at ASC;
$$;

REVOKE ALL ON FUNCTION public.get_public_course_book_modules(UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_course_book_modules(UUID[]) TO anon, authenticated;

-- Update get_student_quiz_questions to return translations while stripping answer keys
DROP FUNCTION IF EXISTS public.get_student_quiz_questions(UUID);

CREATE FUNCTION public.get_student_quiz_questions(
    p_quiz_id UUID
)
RETURNS TABLE (
    id UUID,
    quiz_id UUID,
    question_text TEXT,
    question_type TEXT,
    options JSONB,
    marks INT,
    order_index INT,
    translations JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        q.id,
        q.quiz_id,
        q.question_text,
        COALESCE(q.question_type, 'multiple_choice')::TEXT AS question_type,
        q.options,
        q.marks,
        q.order_index,
        COALESCE(q.translations, '{}'::jsonb) AS translations
    FROM public.quiz_questions q
    WHERE q.quiz_id = p_quiz_id
    ORDER BY q.order_index ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_student_quiz_questions(UUID) TO authenticated;

-- Safe helper RPC returning ONLY question id + translations for an active student attempt
CREATE OR REPLACE FUNCTION public.get_exam_question_translations(
    p_attempt_id UUID
)
RETURNS TABLE (
    id UUID,
    translations JSONB
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_exam_id UUID;
BEGIN
    SELECT ea.exam_id
    INTO v_exam_id
    FROM public.exam_attempts ea
    WHERE ea.id = p_attempt_id
      AND (
          ea.student_id = auth.uid()
          OR public.is_admin()
          OR public.is_super_admin()
      )
    LIMIT 1;

    IF v_exam_id IS NULL THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        eq.id,
        COALESCE(eq.translations, '{}'::jsonb) AS translations
    FROM public.exam_questions eq
    WHERE eq.exam_id = v_exam_id
    ORDER BY eq.order_index ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_exam_question_translations(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_exam_question_translations(UUID) TO authenticated;
