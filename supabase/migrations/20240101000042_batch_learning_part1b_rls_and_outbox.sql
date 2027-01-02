-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 1 / PART 1B — TIME-GATED RLS & OUTBOX)
-- Migration: 20240101000042_batch_learning_part1b_rls_and_outbox.sql
-- Additive-only: keeps self-paced courses working under existing RLS unchanged.
-- Tightens delivery_mode = 'batch' content/live/assignment/exam access with
-- confirmed batch membership + release windows (supports p_now testability).
-- Adds batch_scheduler_runs (plus scheduler_runs view) and batch_email_outbox.
-- ==============================================================================

-- 1. Scheduler run audit table & compatibility view
CREATE TABLE IF NOT EXISTS public.batch_scheduler_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_name TEXT NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    finished_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'running'
        CHECK (status IN ('running', 'success', 'failed', 'skipped')),
    rows_affected INT NOT NULL DEFAULT 0,
    error TEXT
);

CREATE INDEX IF NOT EXISTS idx_batch_scheduler_runs_job_started
    ON public.batch_scheduler_runs(job_name, started_at DESC);

CREATE OR REPLACE VIEW public.scheduler_runs AS
SELECT id, job_name, started_at, finished_at, status, rows_affected, error
FROM public.batch_scheduler_runs;

ALTER TABLE public.batch_scheduler_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read batch scheduler runs" ON public.batch_scheduler_runs;
CREATE POLICY "Admins read batch scheduler runs"
    ON public.batch_scheduler_runs FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.has_permission('view_reports')
    );

-- 2. Email outbox table (decouples cron notifications from external SMTP calls)
CREATE TABLE IF NOT EXISTS public.batch_email_outbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    to_email TEXT NOT NULL CHECK (LENGTH(TRIM(to_email)) > 3),
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    html_body TEXT,
    status TEXT NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'sending', 'sent', 'failed')),
    attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    send_after TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    locked_at TIMESTAMPTZ,
    last_error TEXT,
    sent_at TIMESTAMPTZ,
    dedupe_key TEXT UNIQUE,
    batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
    batch_item_id UUID REFERENCES public.batch_items(id) ON DELETE SET NULL,
    student_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_batch_email_outbox_queue
    ON public.batch_email_outbox(status, send_after)
    WHERE status IN ('queued', 'sending');

CREATE INDEX IF NOT EXISTS idx_batch_email_outbox_student_id
    ON public.batch_email_outbox(student_id);

CREATE INDEX IF NOT EXISTS idx_batch_email_outbox_batch_id
    ON public.batch_email_outbox(batch_id);

DROP TRIGGER IF EXISTS trg_batch_email_outbox_updated_at ON public.batch_email_outbox;
CREATE TRIGGER trg_batch_email_outbox_updated_at
    BEFORE UPDATE ON public.batch_email_outbox
    FOR EACH ROW
    EXECUTE FUNCTION public._batch_touch_updated_at();

ALTER TABLE public.batch_email_outbox ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read batch email outbox" ON public.batch_email_outbox;
CREATE POLICY "Admins read batch email outbox"
    ON public.batch_email_outbox FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.has_permission('manage_notifications')
        OR (
            batch_id IS NOT NULL
            AND EXISTS (
                SELECT 1 FROM public.batches b
                WHERE b.id = batch_email_outbox.batch_id
                  AND public.is_assigned_admin(b.course_id)
            )
        )
    );

-- 3. Outbox claim & completion RPCs (called by batch-send-emails edge function)
CREATE OR REPLACE FUNCTION public.claim_batch_email_outbox(
    p_limit INT DEFAULT 10,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS SETOF public.batch_email_outbox
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_limit INT := LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50);
BEGIN
    -- Only service role / cron worker (auth.uid() IS NULL) or super_admin may claim outbox rows
    IF NOT (auth.uid() IS NULL OR public.is_super_admin()) THEN
        RAISE EXCEPTION 'Forbidden: Only edge workers or super admins can claim outbox emails';
    END IF;

    RETURN QUERY
    WITH candidates AS (
        SELECT o.id
        FROM public.batch_email_outbox o
        WHERE o.attempts < o.max_attempts
          AND (
              (o.status = 'queued' AND o.send_after <= v_ts)
              OR (o.status = 'sending' AND (o.locked_at IS NULL OR o.locked_at <= v_ts - INTERVAL '10 minutes'))
          )
        ORDER BY o.send_after ASC, o.created_at ASC
        LIMIT v_limit
        FOR UPDATE OF o SKIP LOCKED
    )
    UPDATE public.batch_email_outbox o
    SET status = 'sending',
        locked_at = v_ts,
        updated_at = v_ts
    FROM candidates c
    WHERE o.id = c.id
    RETURNING o.*;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_batch_email_outbox(INT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_batch_email_outbox(INT, TIMESTAMPTZ) TO service_role;

CREATE OR REPLACE FUNCTION public.complete_batch_email_outbox(
    p_id UUID,
    p_success BOOLEAN,
    p_error TEXT DEFAULT NULL,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.batch_email_outbox
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_row public.batch_email_outbox%ROWTYPE;
    v_next_attempts INT;
    v_backoff_minutes INT;
    v_clean_err TEXT := NULLIF(LEFT(TRIM(COALESCE(p_error, '')), 500), '');
BEGIN
    IF NOT (auth.uid() IS NULL OR public.is_super_admin()) THEN
        RAISE EXCEPTION 'Forbidden: Only edge workers or super admins can complete outbox emails';
    END IF;

    SELECT * INTO v_row FROM public.batch_email_outbox WHERE id = p_id FOR UPDATE;
    IF v_row.id IS NULL THEN
        RAISE EXCEPTION 'Outbox row not found';
    END IF;

    IF p_success THEN
        UPDATE public.batch_email_outbox
        SET status = 'sent',
            sent_at = v_ts,
            locked_at = NULL,
            last_error = NULL,
            updated_at = v_ts
        WHERE id = p_id
        RETURNING * INTO v_row;
    ELSE
        v_next_attempts := COALESCE(v_row.attempts, 0) + 1;
        IF v_next_attempts >= COALESCE(v_row.max_attempts, 5) THEN
            UPDATE public.batch_email_outbox
            SET status = 'failed',
                attempts = v_next_attempts,
                locked_at = NULL,
                last_error = COALESCE(v_clean_err, 'SMTP delivery failed after max retries'),
                updated_at = v_ts
            WHERE id = p_id
            RETURNING * INTO v_row;
        ELSE
            v_backoff_minutes := LEAST(60, POWER(2, v_next_attempts)::INT);
            UPDATE public.batch_email_outbox
            SET status = 'queued',
                attempts = v_next_attempts,
                send_after = v_ts + make_interval(mins => v_backoff_minutes),
                locked_at = NULL,
                last_error = COALESCE(v_clean_err, 'Temporary SMTP failure'),
                updated_at = v_ts
            WHERE id = p_id
            RETURNING * INTO v_row;
        END IF;
    END IF;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_batch_email_outbox(UUID, BOOLEAN, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_batch_email_outbox(UUID, BOOLEAN, TEXT, TIMESTAMPTZ) TO service_role;

CREATE OR REPLACE FUNCTION public.get_scheduler_health(
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_runs JSONB;
    v_outbox JSONB;
BEGIN
    IF NOT (
        public.is_super_admin()
        OR public.has_permission('view_reports')
        OR public.has_permission('manage_notifications')
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    SELECT COALESCE(jsonb_agg(r ORDER BY r.started_at DESC), '[]'::jsonb)
    INTO v_runs
    FROM (
        SELECT id, job_name, started_at, finished_at, status, rows_affected, error
        FROM public.batch_scheduler_runs
        ORDER BY started_at DESC
        LIMIT 30
    ) r;

    SELECT jsonb_build_object(
        'queued', COUNT(*) FILTER (WHERE status = 'queued'),
        'sending', COUNT(*) FILTER (WHERE status = 'sending'),
        'sent', COUNT(*) FILTER (WHERE status = 'sent'),
        'failed', COUNT(*) FILTER (WHERE status = 'failed'),
        'sent_last_24h', COUNT(*) FILTER (WHERE status = 'sent' AND sent_at >= v_ts - INTERVAL '24 hours')
    )
    INTO v_outbox
    FROM public.batch_email_outbox;

    RETURN jsonb_build_object(
        'server_time', v_ts,
        'runs', v_runs,
        'outbox', v_outbox
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_scheduler_health(TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_scheduler_health(TIMESTAMPTZ) TO authenticated;

-- 4. Time-Gated Content & Assessment Helper Functions (p_now for SQL testability)
CREATE OR REPLACE FUNCTION public.batch_can_access_lesson(
    p_session_id UUID,
    p_user_id UUID DEFAULT auth.uid(),
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN p_session_id IS NULL OR p_user_id IS NULL THEN FALSE
        ELSE EXISTS (
            SELECT 1
            FROM public.batch_items bi
            JOIN public.batch_enrollments be ON be.batch_id = bi.batch_id
            WHERE bi.kind = 'lesson'
              AND bi.ref_id = p_session_id
              AND be.student_id = p_user_id
              AND be.status IN ('confirmed', 'completed')
              AND bi.opens_at <= COALESCE(p_now, timezone('utc'::text, now()))
        )
    END;
$$;

REVOKE ALL ON FUNCTION public.batch_can_access_lesson(UUID, UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_can_access_lesson(UUID, UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_can_access_material(
    p_material_id UUID,
    p_user_id UUID DEFAULT auth.uid(),
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN p_material_id IS NULL OR p_user_id IS NULL THEN FALSE
        ELSE EXISTS (
            SELECT 1
            FROM public.learning_materials lm
            WHERE lm.id = p_material_id
              AND (
                  (lm.session_id IS NOT NULL AND public.batch_can_access_lesson(lm.session_id, p_user_id, p_now))
                  OR (
                      lm.session_id IS NULL
                      AND EXISTS (
                          SELECT 1
                          FROM public.batches b
                          JOIN public.batch_enrollments be ON be.batch_id = b.id
                          WHERE b.course_id = lm.course_id
                            AND be.student_id = p_user_id
                            AND be.status IN ('confirmed', 'completed')
                            AND b.starts_on <= COALESCE(p_now, timezone('utc'::text, now()))
                      )
                  )
              )
        )
    END;
$$;

REVOKE ALL ON FUNCTION public.batch_can_access_material(UUID, UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_can_access_material(UUID, UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_can_access_live_session(
    p_live_session_id UUID,
    p_user_id UUID DEFAULT auth.uid(),
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN p_live_session_id IS NULL OR p_user_id IS NULL THEN FALSE
        ELSE EXISTS (
            SELECT 1
            FROM public.live_sessions ls
            JOIN public.batch_items bi
                ON bi.batch_id = ls.batch_id
               AND bi.kind = 'live_class'
               AND bi.ref_id = ls.id
            JOIN public.batch_enrollments be
                ON be.batch_id = ls.batch_id
               AND be.student_id = p_user_id
               AND be.status IN ('confirmed', 'completed')
            WHERE ls.id = p_live_session_id
              AND ls.batch_id IS NOT NULL
              AND COALESCE(ls.is_published, TRUE) = TRUE
              AND COALESCE(p_now, timezone('utc'::text, now())) >= (bi.opens_at - INTERVAL '10 minutes')
              AND (bi.closes_at IS NULL OR COALESCE(p_now, timezone('utc'::text, now())) <= bi.closes_at)
        )
    END;
$$;

REVOKE ALL ON FUNCTION public.batch_can_access_live_session(UUID, UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_can_access_live_session(UUID, UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_can_access_assignment(
    p_assignment_id UUID,
    p_user_id UUID DEFAULT auth.uid(),
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN p_assignment_id IS NULL OR p_user_id IS NULL THEN FALSE
        ELSE EXISTS (
            SELECT 1
            FROM public.assignments a
            JOIN public.batches b ON b.id = a.batch_id
            JOIN public.batch_items bi
                ON bi.batch_id = a.batch_id
               AND bi.kind = 'assignment'
               AND bi.ref_id = a.id
            JOIN public.batch_enrollments be
                ON be.batch_id = a.batch_id
               AND be.student_id = p_user_id
               AND be.status IN ('confirmed', 'completed')
            WHERE a.id = p_assignment_id
              AND a.batch_id IS NOT NULL
              AND COALESCE(a.is_published, TRUE) = TRUE
              AND bi.opens_at <= COALESCE(p_now, timezone('utc'::text, now()))
              AND (
                  bi.closes_at IS NULL
                  OR COALESCE(p_now, timezone('utc'::text, now())) <= (
                      bi.closes_at + make_interval(days => GREATEST(0, COALESCE(b.late_cutoff_days, 0)))
                  )
                  OR EXISTS (
                      SELECT 1 FROM public.assignment_submissions s
                      WHERE s.assignment_id = a.id AND s.student_id = p_user_id
                  )
              )
        )
    END;
$$;

REVOKE ALL ON FUNCTION public.batch_can_access_assignment(UUID, UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_can_access_assignment(UUID, UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_can_access_exam(
    p_exam_id UUID,
    p_user_id UUID DEFAULT auth.uid(),
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN p_exam_id IS NULL OR p_user_id IS NULL THEN FALSE
        ELSE EXISTS (
            SELECT 1
            FROM public.examinations e
            JOIN public.batches b ON b.id = e.batch_id
            JOIN public.batch_items bi
                ON bi.batch_id = e.batch_id
               AND bi.kind = 'exam'
               AND bi.ref_id = e.id
            JOIN public.batch_enrollments be
                ON be.batch_id = e.batch_id
               AND be.student_id = p_user_id
               AND be.status IN ('confirmed', 'completed')
            WHERE e.id = p_exam_id
              AND e.batch_id IS NOT NULL
              AND COALESCE(e.is_published, TRUE) = TRUE
              AND bi.opens_at <= COALESCE(p_now, timezone('utc'::text, now()))
              AND COALESCE(p_now, timezone('utc'::text, now())) <= COALESCE(bi.closes_at, b.ends_on)
        )
    END;
$$;

REVOKE ALL ON FUNCTION public.batch_can_access_exam(UUID, UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_can_access_exam(UUID, UUID, TIMESTAMPTZ) TO authenticated;

-- Helper RPCs returning gated links & answer-stripped batch exam questions (testable with p_now)
CREATE OR REPLACE FUNCTION public.batch_get_live_meeting_link(
    p_live_session_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_ls public.live_sessions%ROWTYPE;
    v_item public.batch_items%ROWTYPE;
    v_is_staff BOOLEAN := FALSE;
    v_is_open BOOLEAN := FALSE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_ls FROM public.live_sessions WHERE id = p_live_session_id;
    IF v_ls.id IS NULL OR v_ls.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch live session not found';
    END IF;

    v_is_staff := public.is_super_admin()
        OR public.is_assigned_admin(v_ls.course_id)
        OR public.is_assigned_instructor(v_ls.course_id);

    IF NOT v_is_staff AND NOT public.is_batch_member(v_ls.batch_id, v_uid) THEN
        RAISE EXCEPTION 'Forbidden: Confirmed batch membership required';
    END IF;

    SELECT * INTO v_item
    FROM public.batch_items
    WHERE batch_id = v_ls.batch_id AND kind = 'live_class' AND ref_id = p_live_session_id
    LIMIT 1;

    v_is_open := v_is_staff OR public.batch_can_access_live_session(p_live_session_id, v_uid, v_ts);

    RETURN jsonb_build_object(
        'live_session_id', v_ls.id,
        'is_open', v_is_open,
        'opens_at', v_item.opens_at,
        'closes_at', v_item.closes_at,
        'meeting_link', CASE WHEN v_is_open THEN v_ls.meeting_link ELSE NULL END
    );
END;
$$;

REVOKE ALL ON FUNCTION public.batch_get_live_meeting_link(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_get_live_meeting_link(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_get_exam_questions(
    p_exam_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS TABLE (
    id UUID,
    exam_id UUID,
    question_text TEXT,
    question_type TEXT,
    options JSONB,
    marks INT,
    order_index INT,
    translations JSONB
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_exam public.examinations%ROWTYPE;
    v_is_staff BOOLEAN := FALSE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_exam FROM public.examinations WHERE id = p_exam_id;
    IF v_exam.id IS NULL OR v_exam.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch examination not found';
    END IF;

    v_is_staff := public.is_super_admin()
        OR public.is_assigned_admin(v_exam.course_id)
        OR public.is_assigned_instructor(v_exam.course_id);

    IF NOT v_is_staff AND NOT public.batch_can_access_exam(p_exam_id, v_uid, v_ts) THEN
        RAISE EXCEPTION 'Exam is outside its open window or access denied';
    END IF;

    RETURN QUERY
    SELECT
        q.id,
        q.exam_id,
        q.question_text,
        COALESCE(q.question_type, 'multiple_choice')::TEXT AS question_type,
        q.options,
        q.marks,
        q.order_index,
        COALESCE(q.translations, '{}'::jsonb) AS translations
    FROM public.exam_questions q
    WHERE q.exam_id = p_exam_id
    ORDER BY q.order_index ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_get_exam_questions(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_get_exam_questions(UUID, TIMESTAMPTZ) TO authenticated;

-- 5. Content Release Enforcement & Time-Gated RLS Policies
-- Strategy:
--   A. Additive permissive SELECT policies allow confirmed batch members inside their release windows
--      (checked via is_batch_member + batch_items, NOT course_enrollments).
--   B. Additive AS RESTRICTIVE SELECT policies ensure students on delivery_mode = 'batch' courses
--      or batch_id IS NOT NULL rows NEVER bypass time gates via self-paced permissive rules.
--   C. Self-paced courses (delivery_mode = 'self_paced' and batch_id IS NULL) pass unchanged.
--   D. Admin & assigned instructors keep full access.

-- 5a. sessions
DROP POLICY IF EXISTS "Batch members select open lessons" ON public.sessions;
CREATE POLICY "Batch members select open lessons"
    ON public.sessions FOR SELECT
    TO authenticated
    USING (
        public.my_role_level() NOT IN (2, 4)
        AND is_published = TRUE
        AND EXISTS (
            SELECT 1 FROM public.modules m
            JOIN public.courses c ON c.id = m.course_id
            WHERE m.id = sessions.module_id
              AND COALESCE(c.delivery_mode, 'self_paced') = 'batch'
        )
        AND public.batch_can_access_lesson(sessions.id, auth.uid(), timezone('utc'::text, now()))
    );

DROP POLICY IF EXISTS "Batch sessions time-gated select" ON public.sessions;
CREATE POLICY "Batch sessions time-gated select"
    ON public.sessions AS RESTRICTIVE FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = sessions.module_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
        OR NOT EXISTS (
            SELECT 1 FROM public.modules m
            JOIN public.courses c ON c.id = m.course_id
            WHERE m.id = sessions.module_id
              AND COALESCE(c.delivery_mode, 'self_paced') = 'batch'
        )
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND public.batch_can_access_lesson(sessions.id, auth.uid(), timezone('utc'::text, now()))
        )
    );

-- 5b. video_lectures
DROP POLICY IF EXISTS "Batch members select open videos" ON public.video_lectures;
CREATE POLICY "Batch members select open videos"
    ON public.video_lectures FOR SELECT
    TO authenticated
    USING (
        public.my_role_level() NOT IN (2, 4)
        AND is_available = TRUE
        AND EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            JOIN public.courses c ON c.id = m.course_id
            WHERE s.id = video_lectures.session_id
              AND COALESCE(c.delivery_mode, 'self_paced') = 'batch'
        )
        AND public.batch_can_access_lesson(video_lectures.session_id, auth.uid(), timezone('utc'::text, now()))
    );

DROP POLICY IF EXISTS "Batch video lectures time-gated select" ON public.video_lectures;
CREATE POLICY "Batch video lectures time-gated select"
    ON public.video_lectures AS RESTRICTIVE FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = video_lectures.session_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
        OR NOT EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            JOIN public.courses c ON c.id = m.course_id
            WHERE s.id = video_lectures.session_id
              AND COALESCE(c.delivery_mode, 'self_paced') = 'batch'
        )
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND is_available = TRUE
            AND public.batch_can_access_lesson(video_lectures.session_id, auth.uid(), timezone('utc'::text, now()))
        )
    );

-- 5c. learning_materials
DROP POLICY IF EXISTS "Batch members select open materials" ON public.learning_materials;
CREATE POLICY "Batch members select open materials"
    ON public.learning_materials FOR SELECT
    TO authenticated
    USING (
        public.my_role_level() NOT IN (2, 4)
        AND EXISTS (
            SELECT 1 FROM public.courses c
            WHERE c.id = learning_materials.course_id
              AND COALESCE(c.delivery_mode, 'self_paced') = 'batch'
        )
        AND public.batch_can_access_material(learning_materials.id, auth.uid(), timezone('utc'::text, now()))
    );

DROP POLICY IF EXISTS "Batch learning materials time-gated select" ON public.learning_materials;
CREATE POLICY "Batch learning materials time-gated select"
    ON public.learning_materials AS RESTRICTIVE FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR NOT EXISTS (
            SELECT 1 FROM public.courses c
            WHERE c.id = learning_materials.course_id
              AND COALESCE(c.delivery_mode, 'self_paced') = 'batch'
        )
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND public.batch_can_access_material(learning_materials.id, auth.uid(), timezone('utc'::text, now()))
        )
    );

-- 5d. live_sessions (link/row time-gated from opens_at - 10 minutes for confirmed batch members)
DROP POLICY IF EXISTS "Batch members select open live sessions" ON public.live_sessions;
CREATE POLICY "Batch members select open live sessions"
    ON public.live_sessions FOR SELECT
    TO authenticated
    USING (
        public.my_role_level() NOT IN (2, 4)
        AND batch_id IS NOT NULL
        AND public.batch_can_access_live_session(live_sessions.id, auth.uid(), timezone('utc'::text, now()))
    );

DROP POLICY IF EXISTS "Batch live sessions time-gated select" ON public.live_sessions;
CREATE POLICY "Batch live sessions time-gated select"
    ON public.live_sessions AS RESTRICTIVE FOR SELECT
    TO authenticated
    USING (
        batch_id IS NULL
        OR public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND public.batch_can_access_live_session(live_sessions.id, auth.uid(), timezone('utc'::text, now()))
        )
    );

-- 5e. assignments & assignment_questions
DROP POLICY IF EXISTS "Batch members select open assignments" ON public.assignments;
CREATE POLICY "Batch members select open assignments"
    ON public.assignments FOR SELECT
    TO authenticated
    USING (
        public.my_role_level() NOT IN (2, 4)
        AND batch_id IS NOT NULL
        AND public.batch_can_access_assignment(assignments.id, auth.uid(), timezone('utc'::text, now()))
    );

DROP POLICY IF EXISTS "Batch assignments time-gated select" ON public.assignments;
CREATE POLICY "Batch assignments time-gated select"
    ON public.assignments AS RESTRICTIVE FOR SELECT
    TO authenticated
    USING (
        batch_id IS NULL
        OR public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND public.batch_can_access_assignment(assignments.id, auth.uid(), timezone('utc'::text, now()))
        )
    );

DROP POLICY IF EXISTS "Batch members select open assignment questions" ON public.assignment_questions;
CREATE POLICY "Batch members select open assignment questions"
    ON public.assignment_questions FOR SELECT
    TO authenticated
    USING (
        public.my_role_level() NOT IN (2, 4)
        AND EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_questions.assignment_id
              AND a.batch_id IS NOT NULL
              AND public.batch_can_access_assignment(a.id, auth.uid(), timezone('utc'::text, now()))
        )
    );

DROP POLICY IF EXISTS "Batch assignment questions time-gated select" ON public.assignment_questions;
CREATE POLICY "Batch assignment questions time-gated select"
    ON public.assignment_questions AS RESTRICTIVE FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_questions.assignment_id
              AND (
                  a.batch_id IS NULL
                  OR public.is_assigned_admin(a.course_id)
                  OR public.is_assigned_instructor(a.course_id)
                  OR (
                      public.my_role_level() NOT IN (2, 4)
                      AND public.batch_can_access_assignment(a.id, auth.uid(), timezone('utc'::text, now()))
                  )
              )
        )
    );

-- 5f. examinations & exam_questions
DROP POLICY IF EXISTS "Batch members select open examinations" ON public.examinations;
CREATE POLICY "Batch members select open examinations"
    ON public.examinations FOR SELECT
    TO authenticated
    USING (
        public.my_role_level() NOT IN (2, 4)
        AND batch_id IS NOT NULL
        AND public.batch_can_access_exam(examinations.id, auth.uid(), timezone('utc'::text, now()))
    );

DROP POLICY IF EXISTS "Batch examinations time-gated select" ON public.examinations;
CREATE POLICY "Batch examinations time-gated select"
    ON public.examinations AS RESTRICTIVE FOR SELECT
    TO authenticated
    USING (
        batch_id IS NULL
        OR public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND public.batch_can_access_exam(examinations.id, auth.uid(), timezone('utc'::text, now()))
        )
    );

-- 5g. Decision #3: block direct student INSERT/UPDATE on assignment_submissions and exam_attempts for batch rows
DROP POLICY IF EXISTS "Batch submissions direct insert blocked" ON public.assignment_submissions;
CREATE POLICY "Batch submissions direct insert blocked"
    ON public.assignment_submissions AS RESTRICTIVE FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_submissions.assignment_id
              AND (
                  a.batch_id IS NULL
                  OR public.is_assigned_admin(a.course_id)
                  OR public.is_assigned_instructor(a.course_id)
              )
        )
    );

DROP POLICY IF EXISTS "Batch submissions direct update blocked" ON public.assignment_submissions;
CREATE POLICY "Batch submissions direct update blocked"
    ON public.assignment_submissions AS RESTRICTIVE FOR UPDATE
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_submissions.assignment_id
              AND (
                  a.batch_id IS NULL
                  OR public.is_assigned_admin(a.course_id)
                  OR public.is_assigned_instructor(a.course_id)
              )
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_submissions.assignment_id
              AND (
                  a.batch_id IS NULL
                  OR public.is_assigned_admin(a.course_id)
                  OR public.is_assigned_instructor(a.course_id)
              )
        )
    );

DROP POLICY IF EXISTS "Batch exam attempts direct insert blocked" ON public.exam_attempts;
CREATE POLICY "Batch exam attempts direct insert blocked"
    ON public.exam_attempts AS RESTRICTIVE FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_attempts.exam_id
              AND (
                  e.batch_id IS NULL
                  OR public.is_assigned_admin(e.course_id)
                  OR public.is_assigned_instructor(e.course_id)
              )
        )
    );

DROP POLICY IF EXISTS "Batch exam attempts direct update blocked" ON public.exam_attempts;
CREATE POLICY "Batch exam attempts direct update blocked"
    ON public.exam_attempts AS RESTRICTIVE FOR UPDATE
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_attempts.exam_id
              AND (
                  e.batch_id IS NULL
                  OR public.is_assigned_admin(e.course_id)
                  OR public.is_assigned_instructor(e.course_id)
              )
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_attempts.exam_id
              AND (
                  e.batch_id IS NULL
                  OR public.is_assigned_admin(e.course_id)
                  OR public.is_assigned_instructor(e.course_id)
              )
        )
    );
