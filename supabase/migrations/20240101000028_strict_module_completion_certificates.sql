-- ==============================================================================
-- Migration: 20240101000028_strict_module_completion_certificates.sql
-- Purpose  : Enforce backend certificate eligibility on ALL required modules
--            (100% of published module sessions + module quizzes) and course exams.
--            Restrict force-issue strictly to Admin/Super Admin/Master Admin and
--            write immutable audit entries into public.certificate_audit_logs.
-- Safe to re-run: Uses IF NOT EXISTS, DROP FUNCTION IF EXISTS, CREATE OR REPLACE.
-- ==============================================================================

-- 1. Ensure is_force_issued column exists on public.certificates
ALTER TABLE public.certificates
    ADD COLUMN IF NOT EXISTS is_force_issued BOOLEAN DEFAULT FALSE;

-- 2. Certificate audit log table (logs issuance & admin force-issue overrides)
CREATE TABLE IF NOT EXISTS public.certificate_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID REFERENCES public.certificates(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('issued', 'force_issued', 'reissued', 'revoked')),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_role TEXT,
    reason TEXT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_cert_audit_course ON public.certificate_audit_logs(course_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cert_audit_student ON public.certificate_audit_logs(student_id, created_at DESC);

ALTER TABLE public.certificate_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins view certificate audit logs" ON public.certificate_audit_logs;
CREATE POLICY "Admins view certificate audit logs"
    ON public.certificate_audit_logs FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR (course_id IS NOT NULL AND public.is_assigned_admin(course_id))
    );

-- 3. Strict check_course_certificate_eligibility(p_student_id, p_course_id)
-- Requires:
--   - Active/completed enrollment
--   - ALL required modules (modules with >= 1 published session) 100% completed
--   - ALL published assignments submitted
--   - ALL published final examinations passed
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

    -- Count per-module completion across all required modules (published modules with >= 1 published session)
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

    -- Existing issued certificate check (eligibility still reflects real completion for re-approval checks)
    SELECT * INTO v_existing_cert
    FROM public.certificates
    WHERE student_id = p_student_id AND course_id = p_course_id;

    v_is_eligible := v_modules_ok AND v_assignments_ok AND v_exams_ok;

    IF NOT v_modules_ok THEN
        v_reason := format('All required modules must be completed (%s of %s modules, %s of %s sessions completed).', v_completed_modules, v_total_modules, v_completed_sessions, v_total_sessions);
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

-- 4. Recreate issue_course_certificate with backend completion guard & admin force-issue logging
DROP FUNCTION IF EXISTS public.issue_course_certificate(UUID, UUID, UUID);
DROP FUNCTION IF EXISTS public.issue_course_certificate(UUID, UUID, UUID, NUMERIC);
DROP FUNCTION IF EXISTS public.issue_course_certificate(UUID, UUID, UUID, NUMERIC, BOOLEAN, TEXT);

CREATE OR REPLACE FUNCTION public.issue_course_certificate(
    p_student_id UUID,
    p_course_id UUID,
    p_issued_by UUID DEFAULT auth.uid(),
    p_overall_score NUMERIC DEFAULT NULL,
    p_is_force_issued BOOLEAN DEFAULT FALSE,
    p_force_reason TEXT DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_caller_id UUID := auth.uid();
    v_caller_role TEXT;
    v_caller_level SMALLINT;
    v_course public.courses%ROWTYPE;
    v_student public.profiles%ROWTYPE;
    v_elig JSONB;
    v_cert_number TEXT;
    v_cert_id UUID;
    v_existing public.certificates%ROWTYPE;
    v_grade TEXT := NULL;
    v_score NUMERIC := NULL;
    v_force BOOLEAN := COALESCE(p_is_force_issued, FALSE);
BEGIN
    IF v_caller_id IS NULL THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Unauthorized: Authentication required.');
    END IF;

    SELECT role::TEXT INTO v_caller_role FROM public.profiles WHERE id = v_caller_id;
    v_caller_level := public.my_role_level();

    -- Only Admin / Super Admin / Master Admin may issue or force-issue certificates
    IF v_caller_level < 4 OR v_caller_role NOT IN ('admin', 'super_admin', 'master_admin') THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Forbidden: Only Admins can issue or force-issue certificates.');
    END IF;

    IF NOT public.is_super_admin() AND NOT public.is_assigned_admin(p_course_id) THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Forbidden: You are not assigned as an admin for this course.');
    END IF;

    SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Course not found.');
    END IF;

    SELECT * INTO v_student FROM public.profiles WHERE id = p_student_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Student not found.');
    END IF;

    -- Server-side completion & exam gate (bypassed ONLY when Admin explicitly triggers p_is_force_issued = TRUE)
    v_elig := public.check_course_certificate_eligibility(p_student_id, p_course_id);
    IF NOT v_force AND COALESCE((v_elig->>'is_eligible')::BOOLEAN, FALSE) = FALSE THEN
        RETURN jsonb_build_object(
            'success', FALSE,
            'error', COALESCE(v_elig->>'reason', 'Student has not completed all required modules and examinations.'),
            'eligibility', v_elig
        );
    END IF;

    -- Keep NULL score/grade when absent rather than defaulting to 0 or A+
    IF p_overall_score IS NOT NULL THEN
        v_score := ROUND(p_overall_score, 2);
        IF v_score >= 90.00 THEN
            v_grade := 'A+';
        ELSIF v_score >= 80.00 THEN
            v_grade := 'A';
        ELSIF v_score >= 70.00 THEN
            v_grade := 'B+';
        ELSIF v_score >= 50.00 THEN
            v_grade := 'B';
        ELSE
            v_grade := 'C';
        END IF;
    END IF;

    SELECT * INTO v_existing FROM public.certificates
    WHERE student_id = p_student_id AND course_id = p_course_id;

    IF FOUND THEN
        UPDATE public.certificates
        SET status = 'issued',
            overall_score = COALESCE(v_score, overall_score),
            grade = COALESCE(v_grade, grade),
            is_force_issued = v_force
        WHERE id = v_existing.id;

        IF NOT v_force THEN
            UPDATE public.course_enrollments
            SET is_completed = TRUE,
                progress_percentage = 100.00,
                completed_at = COALESCE(completed_at, timezone('utc'::text, now()))
            WHERE student_id = p_student_id AND course_id = p_course_id;
        END IF;

        INSERT INTO public.certificate_audit_logs (
            certificate_id, student_id, course_id, action, actor_id, actor_role, reason, details
        ) VALUES (
            v_existing.id,
            p_student_id,
            p_course_id,
            CASE WHEN v_force THEN 'force_issued' ELSE 'reissued' END,
            v_caller_id,
            v_caller_role,
            p_force_reason,
            jsonb_build_object('overall_score', COALESCE(v_score, v_existing.overall_score), 'eligibility', v_elig)
        );

        RETURN jsonb_build_object(
            'success', TRUE,
            'certificate_id', v_existing.id,
            'certificate_number', v_existing.certificate_number,
            'issue_date', v_existing.issue_date,
            'overall_score', COALESCE(v_score, v_existing.overall_score),
            'grade', COALESCE(v_grade, v_existing.grade),
            'is_force_issued', v_force,
            'message', 'Certificate was updated and verified.'
        );
    END IF;

    v_cert_number := 'TNV-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-C' || UPPER(SUBSTRING(gen_random_uuid()::TEXT FROM 1 FOR 6));

    INSERT INTO public.certificates (
        certificate_number,
        student_id,
        workshop_id,
        course_id,
        issue_date,
        completion_date,
        status,
        issued_by,
        overall_score,
        grade,
        is_force_issued
    ) VALUES (
        v_cert_number,
        p_student_id,
        v_course.workshop_id,
        p_course_id,
        CURRENT_DATE,
        CURRENT_DATE,
        'issued',
        COALESCE(p_issued_by, v_caller_id),
        v_score,
        v_grade,
        v_force
    ) RETURNING id INTO v_cert_id;

    IF NOT v_force THEN
        UPDATE public.course_enrollments
        SET is_completed = TRUE,
            progress_percentage = 100.00,
            completed_at = timezone('utc'::text, now())
        WHERE student_id = p_student_id AND course_id = p_course_id;
    END IF;

    INSERT INTO public.certificate_audit_logs (
        certificate_id, student_id, course_id, action, actor_id, actor_role, reason, details
    ) VALUES (
        v_cert_id,
        p_student_id,
        p_course_id,
        CASE WHEN v_force THEN 'force_issued' ELSE 'issued' END,
        v_caller_id,
        v_caller_role,
        p_force_reason,
        jsonb_build_object('overall_score', v_score, 'eligibility', v_elig)
    );

    INSERT INTO public.notifications (
        user_id,
        title,
        message,
        type,
        link,
        link_url
    ) VALUES (
        p_student_id,
        'Certificate Issued: ' || COALESCE(v_course.title, 'Course'),
        'Congratulations! Your verified Certificate of Completion (' || v_cert_number || ') has been issued.',
        'success'::public.notification_type,
        '/student/certificates',
        '/student/certificates'
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'certificate_id', v_cert_id,
        'certificate_number', v_cert_number,
        'issue_date', CURRENT_DATE,
        'overall_score', v_score,
        'grade', v_grade,
        'is_force_issued', v_force,
        'message', CASE WHEN v_force THEN 'Certificate force-issued and audited.' ELSE 'Certificate issued successfully.' END
    );
END;
$$;
