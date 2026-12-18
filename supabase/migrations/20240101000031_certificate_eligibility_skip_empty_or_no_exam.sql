-- ==============================================================================
-- Migration: 20240101000031_certificate_eligibility_skip_empty_or_no_exam.sql
-- Purpose  :
--   1. Fix certificate eligibility rule on the backend:
--      - Student must have completed ALL required modules/sessions (100%).
--      - Only require passing a course examination if the course has a published
--        examination that contains AT LEAST 1 question.
--      - If the course has NO examination (none exists, unpublished, or 0 questions),
--        skip the exam condition so completing all modules makes the student eligible.
--   2. Expose public.is_certificate_eligible(p_course_id, p_student_id).
--   3. Enforce eligibility via RESTRICTIVE RLS policy on public.certificates INSERT
--      while preserving Admin force-issue (is_force_issued = TRUE).
-- Safe to re-run: Uses CREATE OR REPLACE FUNCTION and DROP POLICY IF EXISTS.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.check_course_certificate_eligibility(
    p_student_id UUID,
    p_course_id UUID
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_enrollment public.course_enrollments%ROWTYPE;
    v_total_modules INT := 0;
    v_completed_modules INT := 0;
    v_total_sessions INT := 0;
    v_completed_sessions INT := 0;
    v_progress_pct NUMERIC(5, 2) := 0.00;
    v_total_assignments INT := 0;
    v_submitted_assignments INT := 0;
    v_assignments_ok BOOLEAN := TRUE;
    v_total_exams INT := 0;
    v_passed_exams INT := 0;
    v_exams_ok BOOLEAN := TRUE;
    v_has_exam BOOLEAN := FALSE;
    v_modules_ok BOOLEAN := FALSE;
    v_is_eligible BOOLEAN := FALSE;
    v_existing_cert public.certificates%ROWTYPE;
    v_status_label TEXT := 'Pending: complete all modules';
    v_reason TEXT := NULL;
BEGIN
    SELECT * INTO v_enrollment
    FROM public.course_enrollments
    WHERE student_id = p_student_id AND course_id = p_course_id;

    IF NOT FOUND OR v_enrollment.status NOT IN ('active', 'completed', 'approved', 'enrolled') THEN
        RETURN jsonb_build_object(
            'is_eligible', FALSE,
            'already_issued', FALSE,
            'all_modules_completed', FALSE,
            'completed_modules', 0,
            'total_modules', 0,
            'progress_percentage', 0,
            'total_sessions', 0,
            'completed_sessions', 0,
            'assignments_satisfied', FALSE,
            'exams_satisfied', TRUE,
            'has_exam', FALSE,
            'status_label', 'Pending: complete all modules',
            'reason', 'Student is not actively enrolled in this course.'
        );
    END IF;

    -- 1. All required published modules/sessions must be 100% completed
    SELECT
        COUNT(*) AS mod_total,
        COUNT(*) FILTER (WHERE mod_completed_sessions >= mod_total_sessions) AS mod_done,
        COALESCE(SUM(mod_total_sessions), 0) AS sess_total,
        COALESCE(SUM(mod_completed_sessions), 0) AS sess_done
    INTO
        v_total_modules,
        v_completed_modules,
        v_total_sessions,
        v_completed_sessions
    FROM (
        SELECT
            m.id AS module_id,
            COUNT(s.id) AS mod_total_sessions,
            COUNT(sp.id) FILTER (WHERE sp.is_completed = TRUE) AS mod_completed_sessions
        FROM public.modules m
        JOIN public.sessions s ON s.module_id = m.id AND COALESCE(s.is_published, TRUE) = TRUE
        LEFT JOIN public.session_progress sp
            ON sp.session_id = s.id
           AND sp.student_id = p_student_id
        WHERE m.course_id = p_course_id
          AND COALESCE(m.is_published, TRUE) = TRUE
        GROUP BY m.id
    ) mod_stats;

    IF v_total_sessions > 0 THEN
        v_progress_pct := ROUND((v_completed_sessions::NUMERIC / v_total_sessions::NUMERIC) * 100.0, 2);
        v_modules_ok := (v_total_modules > 0 AND v_completed_modules = v_total_modules AND v_completed_sessions >= v_total_sessions);
    ELSE
        v_progress_pct := 0.00;
        v_modules_ok := FALSE;
    END IF;

    -- Check assignments for this course
    SELECT COUNT(a.id) INTO v_total_assignments
    FROM public.assignments a
    WHERE a.course_id = p_course_id AND COALESCE(a.is_published, TRUE) = TRUE;

    IF v_total_assignments > 0 THEN
        SELECT COUNT(DISTINCT asub.assignment_id) INTO v_submitted_assignments
        FROM public.assignment_submissions asub
        JOIN public.assignments a ON a.id = asub.assignment_id
        WHERE a.course_id = p_course_id
          AND asub.student_id = p_student_id
          AND asub.status IN ('submitted', 'evaluated', 'under_review');

        IF v_submitted_assignments < v_total_assignments THEN
            v_assignments_ok := FALSE;
        END IF;
    END IF;

    -- 2. Only count published examinations that contain AT LEAST 1 question.
    -- 3. If v_total_exams = 0 (no exam, unpublished, or 0 questions), exam condition is skipped.
    SELECT COUNT(e.id) INTO v_total_exams
    FROM public.examinations e
    WHERE e.course_id = p_course_id
      AND COALESCE(e.is_published, FALSE) = TRUE
      AND EXISTS (
          SELECT 1 FROM public.exam_questions eq WHERE eq.exam_id = e.id
      );

    v_has_exam := (v_total_exams > 0);

    IF v_has_exam THEN
        SELECT COUNT(DISTINCT ea.exam_id) INTO v_passed_exams
        FROM public.exam_attempts ea
        JOIN public.examinations e ON e.id = ea.exam_id
        WHERE e.course_id = p_course_id
          AND COALESCE(e.is_published, FALSE) = TRUE
          AND EXISTS (
              SELECT 1 FROM public.exam_questions eq WHERE eq.exam_id = e.id
          )
          AND ea.student_id = p_student_id
          AND (
              ea.is_passed = TRUE
              OR (ea.status = 'evaluated' AND COALESCE(ea.percentage, 0) >= COALESCE(e.passing_percentage, 50))
          );

        IF v_passed_exams < v_total_exams THEN
            v_exams_ok := FALSE;
        END IF;
    END IF;

    SELECT * INTO v_existing_cert
    FROM public.certificates
    WHERE student_id = p_student_id AND course_id = p_course_id;

    v_is_eligible := v_modules_ok AND v_assignments_ok AND v_exams_ok;

    IF v_is_eligible THEN
        v_status_label := 'Eligible';
    ELSIF NOT v_modules_ok THEN
        v_status_label := 'Pending: complete all modules';
        v_reason := format(
            'All required modules must be completed (100%% required; %s of %s modules, %s of %s sessions completed).',
            v_completed_modules,
            v_total_modules,
            v_completed_sessions,
            v_total_sessions
        );
    ELSIF NOT v_assignments_ok THEN
        v_status_label := 'Pending: complete all modules';
        v_reason := format('All course assignments must be submitted (%s of %s submitted).', v_submitted_assignments, v_total_assignments);
    ELSE
        v_status_label := 'Pending: pass the examination';
        v_reason := format('Course final examination must be passed (%s of %s passed).', v_passed_exams, v_total_exams);
    END IF;

    RETURN jsonb_build_object(
        'is_eligible', v_is_eligible,
        'already_issued', (FOUND AND v_existing_cert.status = 'issued'),
        'certificate_number', CASE WHEN FOUND THEN v_existing_cert.certificate_number ELSE NULL END,
        'issue_date', CASE WHEN FOUND THEN v_existing_cert.issue_date ELSE NULL END,
        'status', CASE WHEN FOUND THEN v_existing_cert.status::TEXT ELSE NULL END,
        'all_modules_completed', v_modules_ok,
        'completed_modules', v_completed_modules,
        'total_modules', v_total_modules,
        'progress_percentage', v_progress_pct,
        'total_sessions', v_total_sessions,
        'completed_sessions', v_completed_sessions,
        'sessions_completed', v_modules_ok,
        'total_assignments', v_total_assignments,
        'submitted_assignments', v_submitted_assignments,
        'assignments_satisfied', v_assignments_ok,
        'total_exams', v_total_exams,
        'passed_exams', v_passed_exams,
        'exams_satisfied', v_exams_ok,
        'has_exam', v_has_exam,
        'status_label', v_status_label,
        'reason', v_reason
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_certificate_eligible(
    p_course_id UUID,
    p_student_id UUID
)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
    SELECT COALESCE(
        (public.check_course_certificate_eligibility(p_student_id, p_course_id)->>'is_eligible')::BOOLEAN,
        FALSE
    );
$$;

-- Enforce eligibility at the RLS layer on direct inserts into public.certificates
-- (while allowing Admin force-issue override where is_force_issued = TRUE).
DROP POLICY IF EXISTS "Certificates insert requires eligibility or force issue" ON public.certificates;
CREATE POLICY "Certificates insert requires eligibility or force issue"
    ON public.certificates
    AS RESTRICTIVE
    FOR INSERT
    TO authenticated
    WITH CHECK (
        COALESCE(is_force_issued, FALSE) = TRUE
        OR course_id IS NULL
        OR COALESCE(status::TEXT, 'issued') <> 'issued'
        OR public.is_certificate_eligible(course_id, student_id)
    );
