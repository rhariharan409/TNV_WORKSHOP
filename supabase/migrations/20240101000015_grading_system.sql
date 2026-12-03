-- ==============================================================================
-- TNV WORKSHOP — PROMPT 2: PER-COURSE GRADING SYSTEM
-- Migration: 20240101000015_grading_system.sql
--
-- Depends on:
--   000000_initial_schema.sql: courses, profiles, course_enrollments,
--     assignments, assignment_submissions, quizzes, quiz_attempts,
--     examinations, exam_attempts, live_sessions, attendance
--   000005_admin_course_workflow.sql: course_enrollments.status,
--     has_approved_course_access(UUID)
--   000013_rbac_step1_data_layer.sql: my_role_level(), is_super_admin(),
--     is_assigned_instructor(UUID), course_instructors
--   000014_rbac_stepA_course_admins.sql: is_assigned_admin(UUID), course_admins
-- ==============================================================================

-- 1. GRADING CONFIGS TABLE
CREATE TABLE IF NOT EXISTS public.grading_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL UNIQUE REFERENCES public.courses(id) ON DELETE CASCADE,
    weights JSONB NOT NULL DEFAULT '{"exams": 50, "assignments": 30, "quizzes": 10, "attendance": 10}'::jsonb,
    bands JSONB NOT NULL DEFAULT '[
        {"label": "A+", "min": 90},
        {"label": "A",  "min": 80},
        {"label": "B+", "min": 70},
        {"label": "B",  "min": 60},
        {"label": "C",  "min": 50},
        {"label": "F",  "min": 0}
    ]'::jsonb,
    pass_mark NUMERIC(5, 2) NOT NULL DEFAULT 50 CHECK (pass_mark >= 0 AND pass_mark <= 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_grading_configs_course ON public.grading_configs(course_id);

-- Validate that weights total 100 before insert/update
CREATE OR REPLACE FUNCTION public.validate_grading_config()
RETURNS TRIGGER AS $$
DECLARE
    v_total NUMERIC;
BEGIN
    v_total :=
        COALESCE((NEW.weights->>'exams')::NUMERIC, 0) +
        COALESCE((NEW.weights->>'assignments')::NUMERIC, 0) +
        COALESCE((NEW.weights->>'quizzes')::NUMERIC, 0) +
        COALESCE((NEW.weights->>'attendance')::NUMERIC, 0);

    IF ROUND(v_total, 2) <> 100 THEN
        RAISE EXCEPTION 'Grading weights must total 100 (got %).', v_total;
    END IF;

    IF COALESCE((NEW.weights->>'exams')::NUMERIC, 0) < 0
       OR COALESCE((NEW.weights->>'assignments')::NUMERIC, 0) < 0
       OR COALESCE((NEW.weights->>'quizzes')::NUMERIC, 0) < 0
       OR COALESCE((NEW.weights->>'attendance')::NUMERIC, 0) < 0 THEN
        RAISE EXCEPTION 'Grading weights cannot be negative.';
    END IF;

    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validate_grading_config ON public.grading_configs;
CREATE TRIGGER trg_validate_grading_config
    BEFORE INSERT OR UPDATE ON public.grading_configs
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_grading_config();

-- 2. GRADING CONFIGS RLS (Role-Scoped)
ALTER TABLE public.grading_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Grading configs select policy" ON public.grading_configs;
CREATE POLICY "Grading configs select policy"
    ON public.grading_configs FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR public.has_approved_course_access(course_id)
        OR EXISTS (
            SELECT 1 FROM public.course_enrollments ce
            WHERE ce.course_id = grading_configs.course_id
              AND ce.student_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Staff manage grading configs" ON public.grading_configs;
CREATE POLICY "Staff manage grading configs"
    ON public.grading_configs FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    );

-- 3. INTERNAL GRADE COMPUTATION FUNCTION (reusable by course_student_grades & leaderboard)
-- Not directly exposed to PUBLIC; accessed via role-scoped course_student_grades() and course_leaderboard().
CREATE OR REPLACE FUNCTION public._compute_course_student_grades(
    p_course_id UUID DEFAULT NULL,
    p_student_id UUID DEFAULT NULL
)
RETURNS TABLE (
    course_id UUID,
    course_title TEXT,
    student_id UUID,
    student_name TEXT,
    student_email TEXT,
    progress_percentage NUMERIC(5, 2),
    is_completed BOOLEAN,
    completed_at TIMESTAMPTZ,
    courses_completed_count BIGINT,
    assignment_pct NUMERIC(5, 2),
    quiz_pct NUMERIC(5, 2),
    exam_pct NUMERIC(5, 2),
    attendance_pct NUMERIC(5, 2),
    final_score NUMERIC(5, 2),
    grade_letter TEXT,
    passed BOOLEAN,
    is_provisional BOOLEAN,
    pass_mark NUMERIC(5, 2),
    effective_weights JSONB
) AS $$
BEGIN
    RETURN QUERY
    WITH default_cfg AS (
        SELECT
            '{"exams": 50, "assignments": 30, "quizzes": 10, "attendance": 10}'::jsonb AS weights,
            '[{"label": "A+", "min": 90}, {"label": "A", "min": 80}, {"label": "B+", "min": 70}, {"label": "B", "min": 60}, {"label": "C", "min": 50}, {"label": "F", "min": 0}]'::jsonb AS bands,
            50::NUMERIC(5, 2) AS pass_mark
    ),
    course_meta AS (
        SELECT
            c.id AS c_id,
            c.title AS c_title,
            COALESCE(gc.weights, d.weights) AS cfg_weights,
            COALESCE(gc.bands, d.bands) AS cfg_bands,
            COALESCE(gc.pass_mark, d.pass_mark) AS cfg_pass_mark,
            (SELECT COUNT(*) FROM public.assignments a WHERE a.course_id = c.id AND a.is_published = TRUE) AS assignment_count,
            (SELECT COALESCE(SUM(a.max_marks), 0) FROM public.assignments a WHERE a.course_id = c.id AND a.is_published = TRUE AND a.max_marks > 0) AS total_assignment_max_marks,
            (SELECT COUNT(*) FROM public.quizzes q WHERE q.course_id = c.id AND q.is_published = TRUE) AS quiz_count,
            (SELECT COUNT(*) FROM public.examinations e WHERE e.course_id = c.id AND e.is_published = TRUE) AS exam_count,
            -- Attendance counts only once attendance records exist for at least one live session of this course
            (
                SELECT COUNT(DISTINCT ls.id)
                FROM public.live_sessions ls
                JOIN public.attendance att ON att.live_session_id = ls.id
                WHERE ls.course_id = c.id
            ) AS recorded_attendance_sessions
        FROM public.courses c
        CROSS JOIN default_cfg d
        LEFT JOIN public.grading_configs gc ON gc.course_id = c.id
        WHERE p_course_id IS NULL OR c.id = p_course_id
    ),
    student_completed_totals AS (
        SELECT
            ce2.student_id,
            COUNT(*) FILTER (WHERE COALESCE(ce2.is_completed, FALSE) = TRUE) AS completed_cnt
        FROM public.course_enrollments ce2
        GROUP BY ce2.student_id
    ),
    assignment_scores AS (
        SELECT
            a.course_id,
            sub.student_id,
            ROUND(
                (SUM(
                    CASE
                        WHEN sub.status::text = 'evaluated' AND a.max_marks > 0
                            THEN LEAST(GREATEST(COALESCE(sub.marks_obtained, 0), 0), a.max_marks)
                        ELSE 0
                    END
                ) / NULLIF(cm.total_assignment_max_marks, 0)) * 100,
                2
            )::NUMERIC(5, 2) AS pct
        FROM public.assignments a
        JOIN public.assignment_submissions sub ON sub.assignment_id = a.id
        JOIN course_meta cm ON cm.c_id = a.course_id
        WHERE a.is_published = TRUE
          AND (p_course_id IS NULL OR a.course_id = p_course_id)
          AND (p_student_id IS NULL OR sub.student_id = p_student_id)
        GROUP BY a.course_id, sub.student_id, cm.total_assignment_max_marks
    ),
    quiz_best_per_quiz AS (
        SELECT
            q.course_id,
            q.id AS quiz_id,
            qa.student_id,
            MAX(COALESCE(qa.percentage, 0)) AS best_pct
        FROM public.quizzes q
        JOIN public.quiz_attempts qa ON qa.quiz_id = q.id
        WHERE q.is_published = TRUE
          AND (p_course_id IS NULL OR q.course_id = p_course_id)
          AND (p_student_id IS NULL OR qa.student_id = p_student_id)
        GROUP BY q.course_id, q.id, qa.student_id
    ),
    quiz_scores AS (
        SELECT
            q.course_id,
            qs.student_id,
            ROUND(
                SUM(COALESCE(qb.best_pct, 0)) / NULLIF(COUNT(q.id), 0),
                2
            )::NUMERIC(5, 2) AS pct
        FROM public.quizzes q
        JOIN (SELECT DISTINCT course_id, student_id FROM quiz_best_per_quiz) qs
          ON qs.course_id = q.course_id
        LEFT JOIN quiz_best_per_quiz qb
          ON qb.quiz_id = q.id AND qb.student_id = qs.student_id
        WHERE q.is_published = TRUE
        GROUP BY q.course_id, qs.student_id
    ),
    exam_scores AS (
        SELECT
            e.course_id,
            ea.student_id,
            ROUND(MAX(COALESCE(ea.percentage, 0)), 2)::NUMERIC(5, 2) AS pct
        FROM public.examinations e
        JOIN public.exam_attempts ea ON ea.exam_id = e.id
        WHERE e.is_published = TRUE
          AND ea.status::text IN ('submitted', 'evaluated', 'timed_out')
          AND (p_course_id IS NULL OR e.course_id = p_course_id)
          AND (p_student_id IS NULL OR ea.student_id = p_student_id)
        GROUP BY e.course_id, ea.student_id
    ),
    attendance_scores AS (
        SELECT
            ls.course_id,
            att.student_id,
            ROUND(
                (SUM(
                    CASE
                        WHEN att.status::text IN ('present', 'excused') THEN 1.0
                        WHEN att.status::text = 'late' THEN 0.5
                        ELSE 0.0
                    END
                ) / NULLIF(cm.recorded_attendance_sessions, 0)) * 100,
                2
            )::NUMERIC(5, 2) AS pct
        FROM public.live_sessions ls
        JOIN public.attendance att ON att.live_session_id = ls.id
        JOIN course_meta cm ON cm.c_id = ls.course_id
        WHERE cm.recorded_attendance_sessions > 0
          AND (p_course_id IS NULL OR ls.course_id = p_course_id)
          AND (p_student_id IS NULL OR att.student_id = p_student_id)
        GROUP BY ls.course_id, att.student_id, cm.recorded_attendance_sessions
    ),
    raw_components AS (
        SELECT
            ce.course_id,
            cm.c_title AS course_title,
            ce.student_id,
            COALESCE(p.full_name, 'Student') AS student_name,
            COALESCE(p.email, '') AS student_email,
            COALESCE(ce.progress_percentage, 0)::NUMERIC(5, 2) AS progress_percentage,
            COALESCE(ce.is_completed, FALSE) AS is_completed,
            ce.completed_at,
            COALESCE(sct.completed_cnt, 0) AS courses_completed_count,
            CASE WHEN cm.assignment_count > 0 THEN COALESCE(asg.pct, 0)::NUMERIC(5, 2) ELSE NULL END AS assignment_pct,
            CASE WHEN cm.quiz_count > 0 THEN COALESCE(qzs.pct, 0)::NUMERIC(5, 2) ELSE NULL END AS quiz_pct,
            CASE WHEN cm.exam_count > 0 THEN COALESCE(exs.pct, 0)::NUMERIC(5, 2) ELSE NULL END AS exam_pct,
            CASE WHEN cm.recorded_attendance_sessions > 0 THEN COALESCE(ats.pct, 0)::NUMERIC(5, 2) ELSE NULL END AS attendance_pct,
            COALESCE((cm.cfg_weights->>'assignments')::NUMERIC, 30) AS w_assign_raw,
            COALESCE((cm.cfg_weights->>'quizzes')::NUMERIC, 10) AS w_quiz_raw,
            COALESCE((cm.cfg_weights->>'exams')::NUMERIC, 50) AS w_exam_raw,
            COALESCE((cm.cfg_weights->>'attendance')::NUMERIC, 10) AS w_att_raw,
            cm.cfg_bands,
            cm.cfg_pass_mark
        FROM public.course_enrollments ce
        JOIN course_meta cm ON cm.c_id = ce.course_id
        JOIN public.profiles p ON p.id = ce.student_id
        LEFT JOIN student_completed_totals sct ON sct.student_id = ce.student_id
        LEFT JOIN assignment_scores asg ON asg.course_id = ce.course_id AND asg.student_id = ce.student_id
        LEFT JOIN quiz_scores qzs ON qzs.course_id = ce.course_id AND qzs.student_id = ce.student_id
        LEFT JOIN exam_scores exs ON exs.course_id = ce.course_id AND exs.student_id = ce.student_id
        LEFT JOIN attendance_scores ats ON ats.course_id = ce.course_id AND ats.student_id = ce.student_id
        WHERE (p_course_id IS NULL OR ce.course_id = p_course_id)
          AND (p_student_id IS NULL OR ce.student_id = p_student_id)
    ),
    weighted AS (
        SELECT
            rc.*,
            (
                (CASE WHEN rc.assignment_pct IS NOT NULL THEN rc.w_assign_raw ELSE 0 END) +
                (CASE WHEN rc.quiz_pct IS NOT NULL THEN rc.w_quiz_raw ELSE 0 END) +
                (CASE WHEN rc.exam_pct IS NOT NULL THEN rc.w_exam_raw ELSE 0 END) +
                (CASE WHEN rc.attendance_pct IS NOT NULL THEN rc.w_att_raw ELSE 0 END)
            ) AS active_weight_sum
        FROM raw_components rc
    ),
    scored AS (
        SELECT
            w.*,
            CASE
                WHEN w.active_weight_sum > 0 THEN
                    ROUND(
                        (
                            (CASE WHEN w.assignment_pct IS NOT NULL THEN w.assignment_pct * w.w_assign_raw ELSE 0 END) +
                            (CASE WHEN w.quiz_pct IS NOT NULL THEN w.quiz_pct * w.w_quiz_raw ELSE 0 END) +
                            (CASE WHEN w.exam_pct IS NOT NULL THEN w.exam_pct * w.w_exam_raw ELSE 0 END) +
                            (CASE WHEN w.attendance_pct IS NOT NULL THEN w.attendance_pct * w.w_att_raw ELSE 0 END)
                        ) / w.active_weight_sum,
                        2
                    )::NUMERIC(5, 2)
                ELSE 0::NUMERIC(5, 2)
            END AS calc_final_score,
            jsonb_build_object(
                'exams', CASE WHEN w.exam_pct IS NOT NULL AND w.active_weight_sum > 0 THEN ROUND((w.w_exam_raw / w.active_weight_sum) * 100, 1) ELSE 0 END,
                'assignments', CASE WHEN w.assignment_pct IS NOT NULL AND w.active_weight_sum > 0 THEN ROUND((w.w_assign_raw / w.active_weight_sum) * 100, 1) ELSE 0 END,
                'quizzes', CASE WHEN w.quiz_pct IS NOT NULL AND w.active_weight_sum > 0 THEN ROUND((w.w_quiz_raw / w.active_weight_sum) * 100, 1) ELSE 0 END,
                'attendance', CASE WHEN w.attendance_pct IS NOT NULL AND w.active_weight_sum > 0 THEN ROUND((w.w_att_raw / w.active_weight_sum) * 100, 1) ELSE 0 END
            ) AS calc_effective_weights
        FROM weighted w
    )
    SELECT
        s.course_id,
        s.course_title,
        s.student_id,
        s.student_name,
        s.student_email,
        s.progress_percentage,
        s.is_completed,
        s.completed_at,
        s.courses_completed_count,
        s.assignment_pct,
        s.quiz_pct,
        s.exam_pct,
        s.attendance_pct,
        s.calc_final_score AS final_score,
        COALESCE(
            (
                SELECT b->>'label'
                FROM jsonb_array_elements(s.cfg_bands) AS b
                WHERE s.calc_final_score >= COALESCE((b->>'min')::NUMERIC, 0)
                ORDER BY COALESCE((b->>'min')::NUMERIC, 0) DESC
                LIMIT 1
            ),
            'F'
        ) AS grade_letter,
        (
            s.calc_final_score >= s.cfg_pass_mark
            AND COALESCE(
                (
                    SELECT b->>'label'
                    FROM jsonb_array_elements(s.cfg_bands) AS b
                    WHERE s.calc_final_score >= COALESCE((b->>'min')::NUMERIC, 0)
                    ORDER BY COALESCE((b->>'min')::NUMERIC, 0) DESC
                    LIMIT 1
                ),
                'F'
            ) <> 'F'
        ) AS passed,
        (NOT s.is_completed) AS is_provisional,
        s.cfg_pass_mark AS pass_mark,
        s.calc_effective_weights AS effective_weights
    FROM scored s;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public._compute_course_student_grades(UUID, UUID) FROM PUBLIC, anon, authenticated;

-- 4. PUBLIC ROLE-SCOPED RPC: course_student_grades(p_course_id, p_student_id)
-- - super_admin / master_admin: all rows
-- - admin (4): only courses in course_admins
-- - instructor (2): only courses in course_instructors
-- - student (1): only their own rows (student_id = auth.uid())
CREATE OR REPLACE FUNCTION public.course_student_grades(
    p_course_id UUID DEFAULT NULL,
    p_student_id UUID DEFAULT NULL
)
RETURNS TABLE (
    course_id UUID,
    course_title TEXT,
    student_id UUID,
    student_name TEXT,
    student_email TEXT,
    progress_percentage NUMERIC(5, 2),
    is_completed BOOLEAN,
    completed_at TIMESTAMPTZ,
    courses_completed_count BIGINT,
    assignment_pct NUMERIC(5, 2),
    quiz_pct NUMERIC(5, 2),
    exam_pct NUMERIC(5, 2),
    attendance_pct NUMERIC(5, 2),
    final_score NUMERIC(5, 2),
    grade_letter TEXT,
    passed BOOLEAN,
    is_provisional BOOLEAN,
    pass_mark NUMERIC(5, 2),
    effective_weights JSONB
) AS $$
DECLARE
    v_uid UUID;
    v_level SMALLINT;
BEGIN
    v_uid := auth.uid();
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: Authentication required.';
    END IF;

    v_level := public.my_role_level();

    RETURN QUERY
    SELECT g.*
    FROM public._compute_course_student_grades(
        p_course_id,
        CASE WHEN v_level < 2 THEN v_uid ELSE p_student_id END
    ) g
    WHERE
        v_level >= 5
        OR (v_level = 4 AND public.is_assigned_admin(g.course_id))
        OR (v_level = 2 AND (public.is_assigned_instructor(g.course_id) OR g.student_id = v_uid))
        OR (v_level < 2 AND g.student_id = v_uid);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.course_student_grades(UUID, UUID) TO authenticated;
