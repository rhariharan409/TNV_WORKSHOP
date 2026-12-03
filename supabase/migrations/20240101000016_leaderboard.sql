-- ==============================================================================
-- TNV WORKSHOP — PROMPT 3 (+ AMENDMENTS): PER-COURSE & OVERALL LEADERBOARD
-- Migration: 20240101000016_leaderboard.sql
--
-- Depends on:
--   000000_initial_schema.sql: profiles, courses, course_enrollments
--   000013_rbac_step1_data_layer.sql: my_role_level(), is_super_admin(),
--     is_assigned_instructor(UUID)
--   000014_rbac_stepA_course_admins.sql: is_assigned_admin(UUID)
--   000015_grading_system.sql: _compute_course_student_grades(UUID, UUID)
-- ==============================================================================

-- 1. ADD PRIVACY OPT-OUT TO PROFILES
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS show_on_leaderboard BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. WEEKLY RANK SNAPSHOTS (for rank-change arrows; locked down via RLS)
CREATE TABLE IF NOT EXISTS public.leaderboard_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope TEXT NOT NULL CHECK (scope IN ('course', 'overall')),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    rank BIGINT NOT NULL,
    week_start DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE UNIQUE INDEX IF NOT EXISTS unique_leaderboard_snapshot_entry
    ON public.leaderboard_snapshots (
        scope,
        COALESCE(course_id, '00000000-0000-0000-0000-000000000000'::uuid),
        student_id,
        week_start
    );

CREATE INDEX IF NOT EXISTS idx_leaderboard_snapshots_lookup
    ON public.leaderboard_snapshots (scope, course_id, week_start);

ALTER TABLE public.leaderboard_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "No direct access to leaderboard snapshots" ON public.leaderboard_snapshots;
CREATE POLICY "No direct access to leaderboard snapshots"
    ON public.leaderboard_snapshots FOR ALL
    TO authenticated
    USING (FALSE)
    WITH CHECK (FALSE);

-- 3. HELPER: FORMAT PRIVACY-SAFE DISPLAY NAME (First name + Last initial)
CREATE OR REPLACE FUNCTION public._leaderboard_display_name(
    p_full_name TEXT,
    p_show BOOLEAN
)
RETURNS TABLE (
    display_name TEXT,
    initials TEXT
) AS $$
DECLARE
    v_clean TEXT;
    v_parts TEXT[];
    v_first TEXT;
    v_last TEXT;
BEGIN
    IF NOT COALESCE(p_show, TRUE) THEN
        display_name := 'Anonymous learner';
        initials := 'AL';
        RETURN NEXT;
        RETURN;
    END IF;

    v_clean := btrim(COALESCE(p_full_name, ''));
    IF v_clean = '' THEN
        display_name := 'Student';
        initials := 'S';
        RETURN NEXT;
        RETURN;
    END IF;

    v_parts := regexp_split_to_array(v_clean, '\s+');
    v_first := v_parts[1];

    IF array_length(v_parts, 1) >= 2 THEN
        v_last := v_parts[array_length(v_parts, 1)];
        display_name := v_first || ' ' || UPPER(LEFT(v_last, 1)) || '.';
        initials := UPPER(LEFT(v_first, 1) || LEFT(v_last, 1));
    ELSE
        display_name := v_first;
        initials := UPPER(LEFT(v_first, 1));
    END IF;

    RETURN NEXT;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

REVOKE ALL ON FUNCTION public._leaderboard_display_name(TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;

-- 4. PER-COURSE LEADERBOARD RPC (SECURITY DEFINER)
-- Callable by ANY authenticated user for any published course;
-- staff retain access to unpublished courses within their RBAC scope.
-- Never returns emails, phone numbers, or other students' user IDs.
CREATE OR REPLACE FUNCTION public.course_leaderboard(
    p_course_id UUID
)
RETURNS TABLE (
    rank BIGINT,
    display_name TEXT,
    initials TEXT,
    score NUMERIC(5, 2),
    grade_letter TEXT,
    progress_percentage NUMERIC(5, 2),
    is_current_user BOOLEAN,
    caller_is_enrolled BOOLEAN,
    rank_change INT,
    is_new_rank BOOLEAN
) AS $$
DECLARE
    v_uid UUID;
    v_level SMALLINT;
    v_is_published BOOLEAN := FALSE;
    v_course_exists BOOLEAN := FALSE;
    v_caller_enrolled BOOLEAN := FALSE;
    v_week_start DATE := date_trunc('week', timezone('utc'::text, now()))::date;
BEGIN
    v_uid := auth.uid();
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: Authentication required.';
    END IF;

    IF p_course_id IS NULL THEN
        RETURN;
    END IF;

    SELECT
        TRUE,
        (COALESCE(c.is_published, FALSE) = TRUE AND (c.status IS NULL OR c.status IN ('published', 'active')))
    INTO v_course_exists, v_is_published
    FROM public.courses c
    WHERE c.id = p_course_id;

    IF NOT COALESCE(v_course_exists, FALSE) THEN
        RETURN;
    END IF;

    v_level := public.my_role_level();

    IF NOT v_is_published THEN
        IF NOT (
            v_level >= 5
            OR (v_level = 4 AND public.is_assigned_admin(p_course_id))
            OR (v_level = 2 AND public.is_assigned_instructor(p_course_id))
        ) THEN
            RAISE EXCEPTION 'Forbidden: You do not have access to this unpublished course leaderboard.';
        END IF;
    END IF;

    SELECT EXISTS (
        SELECT 1
        FROM public.course_enrollments ce
        WHERE ce.course_id = p_course_id
          AND ce.student_id = v_uid
          AND (ce.status IS NULL OR ce.status IN ('active', 'completed', 'enrolled'))
    )
    INTO v_caller_enrolled;

    -- Record current week's snapshot (first evaluation this week) without overwriting prior weeks
    INSERT INTO public.leaderboard_snapshots (scope, course_id, student_id, rank, week_start)
    SELECT
        'course',
        p_course_id,
        r.student_id,
        r.calc_rank,
        v_week_start
    FROM (
        SELECT
            g.student_id,
            RANK() OVER (
                ORDER BY
                    g.final_score DESC,
                    COALESCE(g.exam_pct, 0) DESC,
                    g.completed_at ASC NULLS LAST
            ) AS calc_rank
        FROM public._compute_course_student_grades(p_course_id, NULL) g
    ) r
    ON CONFLICT DO NOTHING;

    RETURN QUERY
    WITH ranked AS (
        SELECT
            g.student_id,
            RANK() OVER (
                ORDER BY
                    g.final_score DESC,
                    COALESCE(g.exam_pct, 0) DESC,
                    g.completed_at ASC NULLS LAST
            ) AS calc_rank,
            g.final_score,
            g.grade_letter,
            g.progress_percentage,
            COALESCE(p.show_on_leaderboard, TRUE) AS show_flag,
            p.full_name
        FROM public._compute_course_student_grades(p_course_id, NULL) g
        JOIN public.profiles p ON p.id = g.student_id
    ),
    prev_ranks AS (
        SELECT DISTINCT ON (ls.student_id)
            ls.student_id,
            ls.rank AS prev_rank
        FROM public.leaderboard_snapshots ls
        WHERE ls.scope = 'course'
          AND ls.course_id = p_course_id
          AND ls.week_start < v_week_start
        ORDER BY ls.student_id, ls.week_start DESC
    )
    SELECT
        r.calc_rank AS rank,
        dn.display_name,
        dn.initials,
        r.final_score AS score,
        r.grade_letter,
        r.progress_percentage,
        (r.student_id = v_uid) AS is_current_user,
        v_caller_enrolled AS caller_is_enrolled,
        CASE
            WHEN pr.prev_rank IS NOT NULL THEN (pr.prev_rank - r.calc_rank)::INT
            ELSE NULL
        END AS rank_change,
        (pr.prev_rank IS NULL) AS is_new_rank
    FROM ranked r
    LEFT JOIN prev_ranks pr ON pr.student_id = r.student_id
    CROSS JOIN LATERAL public._leaderboard_display_name(r.full_name, r.show_flag) dn
    ORDER BY r.calc_rank ASC, dn.display_name ASC;
END;
$$ LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.course_leaderboard(UUID) TO authenticated;

-- 5. OVERALL PLATFORM LEADERBOARD RPC (SECURITY DEFINER)
-- Ranks students across all published courses by courses completed, then average score.
-- Never returns emails, phone numbers, or other students' user IDs.
CREATE OR REPLACE FUNCTION public.overall_leaderboard()
RETURNS TABLE (
    rank BIGINT,
    display_name TEXT,
    initials TEXT,
    courses_completed BIGINT,
    avg_score NUMERIC(5, 2),
    courses_enrolled BIGINT,
    is_current_user BOOLEAN,
    rank_change INT,
    is_new_rank BOOLEAN
) AS $$
DECLARE
    v_uid UUID;
    v_week_start DATE := date_trunc('week', timezone('utc'::text, now()))::date;
BEGIN
    v_uid := auth.uid();
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: Authentication required.';
    END IF;

    INSERT INTO public.leaderboard_snapshots (scope, course_id, student_id, rank, week_start)
    SELECT
        'overall',
        NULL,
        r.student_id,
        r.calc_rank,
        v_week_start
    FROM (
        SELECT
            agg.student_id,
            RANK() OVER (
                ORDER BY agg.completed_cnt DESC, agg.mean_score DESC
            ) AS calc_rank
        FROM (
            SELECT
                g.student_id,
                COUNT(*) FILTER (WHERE g.is_completed) AS completed_cnt,
                ROUND(AVG(g.final_score), 2)::NUMERIC(5, 2) AS mean_score
            FROM public._compute_course_student_grades(NULL, NULL) g
            JOIN public.courses c ON c.id = g.course_id
            WHERE COALESCE(c.is_published, FALSE) = TRUE
              AND (c.status IS NULL OR c.status IN ('published', 'active'))
            GROUP BY g.student_id
        ) agg
    ) r
    ON CONFLICT DO NOTHING;

    RETURN QUERY
    WITH agg AS (
        SELECT
            g.student_id,
            COUNT(*) FILTER (WHERE g.is_completed) AS completed_cnt,
            ROUND(AVG(g.final_score), 2)::NUMERIC(5, 2) AS mean_score,
            COUNT(*) AS enrolled_cnt
        FROM public._compute_course_student_grades(NULL, NULL) g
        JOIN public.courses c ON c.id = g.course_id
        WHERE COALESCE(c.is_published, FALSE) = TRUE
          AND (c.status IS NULL OR c.status IN ('published', 'active'))
        GROUP BY g.student_id
    ),
    ranked AS (
        SELECT
            a.student_id,
            RANK() OVER (
                ORDER BY a.completed_cnt DESC, a.mean_score DESC
            ) AS calc_rank,
            a.completed_cnt,
            a.mean_score,
            a.enrolled_cnt,
            COALESCE(p.show_on_leaderboard, TRUE) AS show_flag,
            p.full_name
        FROM agg a
        JOIN public.profiles p ON p.id = a.student_id
    ),
    prev_ranks AS (
        SELECT DISTINCT ON (ls.student_id)
            ls.student_id,
            ls.rank AS prev_rank
        FROM public.leaderboard_snapshots ls
        WHERE ls.scope = 'overall'
          AND ls.course_id IS NULL
          AND ls.week_start < v_week_start
        ORDER BY ls.student_id, ls.week_start DESC
    )
    SELECT
        r.calc_rank AS rank,
        dn.display_name,
        dn.initials,
        r.completed_cnt AS courses_completed,
        r.mean_score AS avg_score,
        r.enrolled_cnt AS courses_enrolled,
        (r.student_id = v_uid) AS is_current_user,
        CASE
            WHEN pr.prev_rank IS NOT NULL THEN (pr.prev_rank - r.calc_rank)::INT
            ELSE NULL
        END AS rank_change,
        (pr.prev_rank IS NULL) AS is_new_rank
    FROM ranked r
    LEFT JOIN prev_ranks pr ON pr.student_id = r.student_id
    CROSS JOIN LATERAL public._leaderboard_display_name(r.full_name, r.show_flag) dn
    ORDER BY r.calc_rank ASC, dn.display_name ASC;
END;
$$ LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.overall_leaderboard() TO authenticated;
