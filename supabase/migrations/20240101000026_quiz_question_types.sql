-- Migration: 20240101000026_quiz_question_types.sql
-- Additive support for Multiple Choice, Checkboxes, and Short Answer quiz questions.
-- Existing questions remain 'multiple_choice' with their existing scores unchanged.

-- 1. Extend public.quiz_questions with question_type, correct_option_indices, and accepted short answers
ALTER TABLE public.quiz_questions
  ADD COLUMN IF NOT EXISTS question_type TEXT NOT NULL DEFAULT 'multiple_choice',
  ADD COLUMN IF NOT EXISTS correct_option_indices JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS accepted_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS expected_answer TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'quiz_questions_question_type_check'
      AND conrelid = 'public.quiz_questions'::regclass
  ) THEN
    ALTER TABLE public.quiz_questions
      ADD CONSTRAINT quiz_questions_question_type_check
      CHECK (question_type IN ('multiple_choice', 'checkboxes', 'short_answer'));
  END IF;
END $$;

-- 2. Extend public.quiz_answers so checkbox arrays and short answer text can be stored cleanly
ALTER TABLE public.quiz_answers
  ALTER COLUMN selected_option_index DROP NOT NULL;

ALTER TABLE public.quiz_answers
  ADD COLUMN IF NOT EXISTS selected_option_indices JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS answer_text TEXT;

-- 3. Update get_student_quiz_questions to return question_type while stripping all answer keys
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
    order_index INT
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
        q.order_index
    FROM public.quiz_questions q
    WHERE q.quiz_id = p_quiz_id
    ORDER BY q.order_index ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_student_quiz_questions(UUID) TO authenticated;

-- 4. Update submit_quiz to evaluate multiple_choice, checkboxes (strict exact match), and short_answer (case & extra-space insensitive)
CREATE OR REPLACE FUNCTION public.submit_quiz(
    p_quiz_id UUID,
    p_answers JSONB -- Array of { question_id, selected_option_index?, selected_option_indices?, answer_text? }
)
RETURNS JSONB AS $$
DECLARE
    v_student_id UUID := auth.uid();
    v_quiz public.quizzes%ROWTYPE;
    v_attempt_id UUID;
    v_total_marks INT := 0;
    v_score INT := 0;
    v_percentage NUMERIC(5,2) := 0;
    v_passed BOOLEAN := FALSE;
    v_item JSONB;
    v_q_id UUID;
    v_q_type TEXT;
    v_sel_idx INT;
    v_sel_indices INT[];
    v_correct_idx INT;
    v_correct_indices INT[];
    v_correct_indices_json JSONB;
    v_accepted_json JSONB;
    v_expected_text TEXT;
    v_answer_text TEXT;
    v_norm_student TEXT;
    v_marks INT;
    v_is_correct BOOLEAN;
BEGIN
    IF v_student_id IS NULL THEN
        RAISE EXCEPTION 'Unauthorized';
    END IF;

    SELECT * INTO v_quiz FROM public.quizzes WHERE id = p_quiz_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Quiz not found';
    END IF;

    -- Calculate total marks
    SELECT COALESCE(SUM(marks), 0) INTO v_total_marks
    FROM public.quiz_questions
    WHERE quiz_id = p_quiz_id;

    -- Create attempt record
    INSERT INTO public.quiz_attempts (
        quiz_id,
        student_id,
        total_marks,
        submitted_at,
        status
    ) VALUES (
        p_quiz_id,
        v_student_id,
        v_total_marks,
        now(),
        'completed'
    ) RETURNING id INTO v_attempt_id;

    -- Evaluate each answer according to question_type
    FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_answers, '[]'::jsonb))
    LOOP
        v_q_id := (v_item->>'question_id')::UUID;
        v_sel_idx := NULLIF(v_item->>'selected_option_index', '')::INT;
        v_answer_text := v_item->>'answer_text';

        SELECT
            COALESCE(question_type, 'multiple_choice'),
            correct_option_index,
            correct_option_indices,
            accepted_answers,
            expected_answer,
            marks
        INTO
            v_q_type,
            v_correct_idx,
            v_correct_indices_json,
            v_accepted_json,
            v_expected_text,
            v_marks
        FROM public.quiz_questions
        WHERE id = v_q_id AND quiz_id = p_quiz_id;

        IF FOUND THEN
            v_is_correct := FALSE;
            v_sel_indices := NULL;

            IF v_q_type = 'checkboxes' THEN
                SELECT COALESCE(ARRAY_AGG(DISTINCT val ORDER BY val), '{}'::INT[])
                INTO v_sel_indices
                FROM (
                    SELECT (elem.value)::INT AS val
                    FROM jsonb_array_elements_text(
                        CASE
                            WHEN jsonb_typeof(v_item->'selected_option_indices') = 'array'
                            THEN v_item->'selected_option_indices'
                            ELSE '[]'::jsonb
                        END
                    ) AS elem(value)
                    WHERE elem.value ~ '^\d+$'
                ) s;

                SELECT COALESCE(ARRAY_AGG(DISTINCT val ORDER BY val), '{}'::INT[])
                INTO v_correct_indices
                FROM (
                    SELECT (elem.value)::INT AS val
                    FROM jsonb_array_elements_text(
                        CASE
                            WHEN jsonb_typeof(v_correct_indices_json) = 'array' AND jsonb_array_length(v_correct_indices_json) > 0
                            THEN v_correct_indices_json
                            ELSE jsonb_build_array(v_correct_idx)
                        END
                    ) AS elem(value)
                    WHERE elem.value ~ '^\d+$'
                ) c;

                v_is_correct := (
                    COALESCE(array_length(v_correct_indices, 1), 0) > 0
                    AND v_sel_indices = v_correct_indices
                );
                v_sel_idx := COALESCE(v_sel_idx, v_sel_indices[1]);

            ELSIF v_q_type = 'short_answer' THEN
                v_norm_student := regexp_replace(btrim(lower(COALESCE(v_answer_text, ''))), '\s+', ' ', 'g');

                IF v_norm_student <> '' THEN
                    IF jsonb_typeof(v_accepted_json) = 'array' AND jsonb_array_length(v_accepted_json) > 0 THEN
                        SELECT EXISTS (
                            SELECT 1
                            FROM jsonb_array_elements_text(v_accepted_json) AS acc(val)
                            WHERE regexp_replace(btrim(lower(acc.val)), '\s+', ' ', 'g') = v_norm_student
                              AND regexp_replace(btrim(lower(acc.val)), '\s+', ' ', 'g') <> ''
                        ) INTO v_is_correct;
                    ELSIF COALESCE(btrim(v_expected_text), '') <> '' THEN
                        SELECT EXISTS (
                            SELECT 1
                            FROM regexp_split_to_table(v_expected_text, E'[\n,]+') AS acc(val)
                            WHERE regexp_replace(btrim(lower(acc.val)), '\s+', ' ', 'g') = v_norm_student
                              AND regexp_replace(btrim(lower(acc.val)), '\s+', ' ', 'g') <> ''
                        ) INTO v_is_correct;
                    END IF;
                END IF;
                v_sel_idx := NULL;

            ELSE
                -- multiple_choice (default & legacy questions)
                v_is_correct := (v_sel_idx IS NOT NULL AND v_sel_idx = v_correct_idx);
            END IF;

            IF v_is_correct THEN
                v_score := v_score + v_marks;
            END IF;

            INSERT INTO public.quiz_answers (
                attempt_id,
                question_id,
                selected_option_index,
                selected_option_indices,
                answer_text,
                is_correct,
                marks_awarded
            ) VALUES (
                v_attempt_id,
                v_q_id,
                v_sel_idx,
                CASE
                    WHEN v_q_type = 'checkboxes' THEN COALESCE(to_jsonb(v_sel_indices), '[]'::jsonb)
                    WHEN v_sel_idx IS NOT NULL THEN jsonb_build_array(v_sel_idx)
                    ELSE NULL
                END,
                v_answer_text,
                v_is_correct,
                CASE WHEN v_is_correct THEN v_marks ELSE 0 END
            );
        END IF;
    END LOOP;

    IF v_total_marks > 0 THEN
        v_percentage := ROUND((v_score::NUMERIC / v_total_marks::NUMERIC) * 100.0, 2);
    END IF;

    v_passed := (v_percentage >= v_quiz.passing_percentage);

    UPDATE public.quiz_attempts
    SET score = v_score,
        percentage = v_percentage,
        is_passed = v_passed
    WHERE id = v_attempt_id;

    RETURN jsonb_build_object(
        'attempt_id', v_attempt_id,
        'score', v_score,
        'total_marks', v_total_marks,
        'percentage', v_percentage,
        'is_passed', v_passed
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
