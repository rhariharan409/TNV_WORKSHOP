-- ==============================================================================
-- Migration: 20240101000030_require_100_percent_modules_and_template_default.sql
-- Purpose  :
--   1. Change the default value of certificate_templates.min_course_progress_percentage
--      to 100.00 for newly created templates (preserving the column/field).
--   2. Re-enforce on the backend that course & workshop certificate eligibility
--      ALWAYS requires 100% completion of ALL required modules and published sessions,
--      regardless of any template's min_course_progress_percentage value.
-- Safe to re-run: Additive only; uses ALTER COLUMN SET DEFAULT and CREATE OR REPLACE.
-- ==============================================================================

-- 1. Set default Min Progress to 100.00 for new certificate templates (do NOT drop column)
ALTER TABLE public.certificate_templates
    ALTER COLUMN min_course_progress_percentage SET DEFAULT 100.00;

-- 2. Course eligibility RPC: ALWAYS requires 100% of all required modules & sessions,
--    assignments, and course final exams, ignoring template.min_course_progress_percentage.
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
    v_modules_ok BOOLEAN := FALSE;
    v_is_eligible BOOLEAN := FALSE;
    v_existing_cert public.certificates%ROWTYPE;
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
            'exams_satisfied', FALSE,
            'reason', 'Student is not actively enrolled in this course.'
        );
    END IF;

    -- Intentionally does NOT read certificate_templates.min_course_progress_percentage:
    -- 100% completion across all required modules & published sessions is always enforced.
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

    -- Check examinations for this course (must pass if course has any published exam)
    SELECT COUNT(e.id) INTO v_total_exams
    FROM public.examinations e
    WHERE e.course_id = p_course_id AND COALESCE(e.is_published, TRUE) = TRUE;

    IF v_total_exams > 0 THEN
        SELECT COUNT(DISTINCT ea.exam_id) INTO v_passed_exams
        FROM public.exam_attempts ea
        JOIN public.examinations e ON e.id = ea.exam_id
        WHERE e.course_id = p_course_id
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

    IF NOT v_modules_ok THEN
        v_reason := format(
            'All required modules must be completed (100%% required; %s of %s modules, %s of %s sessions completed).',
            v_completed_modules,
            v_total_modules,
            v_completed_sessions,
            v_total_sessions
        );
    ELSIF NOT v_assignments_ok THEN
        v_reason := format('All course assignments must be submitted (%s of %s submitted).', v_submitted_assignments, v_total_assignments);
    ELSIF NOT v_exams_ok THEN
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
        'reason', v_reason
    );
END;
$$;

-- 3. Workshop eligibility RPC: update legacy 75% rule to strictly require 100% of
--    all required modules & sessions, assignments, and approved projects,
--    regardless of template min_course_progress_percentage.
CREATE OR REPLACE FUNCTION public.check_certificate_eligibility(
    p_student_id UUID,
    p_workshop_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_enrollment public.workshop_enrollments%ROWTYPE;
    v_total_modules INT := 0;
    v_completed_modules INT := 0;
    v_total_sessions INT := 0;
    v_completed_sessions INT := 0;
    v_progress_pct NUMERIC(5, 2) := 0.00;
    v_modules_ok BOOLEAN := FALSE;
    v_total_assignments INT := 0;
    v_submitted_assignments INT := 0;
    v_assignments_ok BOOLEAN := TRUE;
    v_total_projects INT := 0;
    v_approved_projects INT := 0;
    v_projects_ok BOOLEAN := TRUE;
    v_is_eligible BOOLEAN := FALSE;
    v_existing_cert public.certificates%ROWTYPE;
BEGIN
    SELECT * INTO v_enrollment
    FROM public.workshop_enrollments
    WHERE student_id = p_student_id AND workshop_id = p_workshop_id;

    IF NOT FOUND OR v_enrollment.status <> 'approved' THEN
        RETURN jsonb_build_object(
            'is_eligible', FALSE,
            'all_modules_completed', FALSE,
            'reason', 'Enrollment is not approved or payment is pending.'
        );
    END IF;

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
        FROM public.courses c
        JOIN public.modules m ON m.course_id = c.id AND COALESCE(m.is_published, TRUE) = TRUE
        JOIN public.sessions s ON s.module_id = m.id AND COALESCE(s.is_published, TRUE) = TRUE
        LEFT JOIN public.session_progress sp
            ON sp.session_id = s.id
           AND sp.student_id = p_student_id
        WHERE c.workshop_id = p_workshop_id
        GROUP BY m.id
    ) mod_stats;

    IF v_total_sessions > 0 THEN
        v_progress_pct := ROUND((v_completed_sessions::NUMERIC / v_total_sessions::NUMERIC) * 100.0, 2);
        v_modules_ok := (v_total_modules > 0 AND v_completed_modules = v_total_modules AND v_completed_sessions >= v_total_sessions);
    ELSE
        v_progress_pct := 0.00;
        v_modules_ok := FALSE;
    END IF;

    SELECT COUNT(a.id) INTO v_total_assignments
    FROM public.assignments a
    JOIN public.courses c ON c.id = a.course_id
    WHERE c.workshop_id = p_workshop_id AND COALESCE(a.is_published, TRUE) = TRUE;

    IF v_total_assignments > 0 THEN
        SELECT COUNT(DISTINCT asub.assignment_id) INTO v_submitted_assignments
        FROM public.assignment_submissions asub
        JOIN public.assignments a ON a.id = asub.assignment_id
        JOIN public.courses c ON c.id = a.course_id
        WHERE c.workshop_id = p_workshop_id
          AND asub.student_id = p_student_id
          AND asub.status IN ('submitted', 'evaluated', 'under_review');

        IF v_submitted_assignments < v_total_assignments THEN
            v_assignments_ok := FALSE;
        END IF;
    END IF;

    SELECT COUNT(p.id) INTO v_total_projects
    FROM public.projects p
    JOIN public.courses c ON c.id = p.course_id
    WHERE c.workshop_id = p_workshop_id AND COALESCE(p.is_published, TRUE) = TRUE;

    IF v_total_projects > 0 THEN
        SELECT COUNT(DISTINCT psub.project_id) INTO v_approved_projects
        FROM public.project_submissions psub
        JOIN public.projects p ON p.id = psub.project_id
        JOIN public.courses c ON c.id = p.course_id
        WHERE c.workshop_id = p_workshop_id
          AND psub.student_id = p_student_id
          AND psub.status = 'approved';

        IF v_approved_projects < v_total_projects THEN
            v_projects_ok := FALSE;
        END IF;
    END IF;

    SELECT * INTO v_existing_cert
    FROM public.certificates
    WHERE student_id = p_student_id AND workshop_id = p_workshop_id;

    v_is_eligible := v_modules_ok AND v_assignments_ok AND v_projects_ok;

    RETURN jsonb_build_object(
        'is_eligible', v_is_eligible,
        'already_issued', (FOUND AND v_existing_cert.status = 'issued'),
        'certificate_number', CASE WHEN FOUND THEN v_existing_cert.certificate_number ELSE NULL END,
        'issue_date', CASE WHEN FOUND THEN v_existing_cert.issue_date ELSE NULL END,
        'all_modules_completed', v_modules_ok,
        'completed_modules', v_completed_modules,
        'total_modules', v_total_modules,
        'progress_percentage', v_progress_pct,
        'total_sessions', v_total_sessions,
        'completed_sessions', v_completed_sessions,
        'total_assignments', v_total_assignments,
        'submitted_assignments', v_submitted_assignments,
        'assignments_satisfied', v_assignments_ok,
        'total_projects', v_total_projects,
        'approved_projects', v_approved_projects,
        'projects_satisfied', v_projects_ok,
        'reason', CASE WHEN NOT v_modules_ok THEN 'All required modules must be completed (100%) before a certificate can be issued.' ELSE NULL END
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Guard workshop issue_certificate RPC so ineligible students cannot bypass 100% check
CREATE OR REPLACE FUNCTION public.issue_certificate(
    p_student_id UUID,
    p_workshop_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_cert_num TEXT;
    v_cert_id UUID;
    v_workshop public.workshops%ROWTYPE;
    v_eligibility JSONB;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Only administrators can issue certificates';
    END IF;

    v_eligibility := public.check_certificate_eligibility(p_student_id, p_workshop_id);
    IF (v_eligibility->>'already_issued')::BOOLEAN = TRUE THEN
        RETURN jsonb_build_object(
            'success', FALSE,
            'message', 'Certificate already issued',
            'certificate_number', v_eligibility->>'certificate_number'
        );
    END IF;

    IF COALESCE((v_eligibility->>'is_eligible')::BOOLEAN, FALSE) = FALSE THEN
        RETURN jsonb_build_object(
            'success', FALSE,
            'error', COALESCE(v_eligibility->>'reason', 'All required modules must be completed (100%) before issuing a certificate.')
        );
    END IF;

    SELECT * INTO v_workshop FROM public.workshops WHERE id = p_workshop_id;

    v_cert_num := 'TNV-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-' || UPPER(SUBSTRING(MD5(p_student_id::TEXT || p_workshop_id::TEXT || now()::TEXT) FROM 1 FOR 8));

    INSERT INTO public.certificates (
        certificate_number,
        student_id,
        workshop_id,
        issue_date,
        completion_date,
        status
    ) VALUES (
        v_cert_num,
        p_student_id,
        p_workshop_id,
        CURRENT_DATE,
        CURRENT_DATE,
        'issued'
    ) RETURNING id INTO v_cert_id;

    INSERT INTO public.notifications (
        user_id,
        title,
        message,
        type,
        link_url
    ) VALUES (
        p_student_id,
        'Congratulations! Certificate Issued',
        'Your official certificate for ' || COALESCE(v_workshop.title, 'Workshop') || ' is now available for download. ID: ' || v_cert_num,
        'success',
        '/student/certificates'
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'certificate_id', v_cert_id,
        'certificate_number', v_cert_num
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
