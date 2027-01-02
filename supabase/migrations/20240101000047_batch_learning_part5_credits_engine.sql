-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 5 — CREDITS, ATTENDANCE
-- REUSE, EXCUSES, OVERRIDES & MID-BATCH RECALCULATION)
-- Migration: 20240101000047_batch_learning_part5_credits_engine.sql
-- Additive-only:
--   1. Adds optional recording partial credit settings on batches + live_sessions
--   2. Adds calculation_detail on batch_credit_ledger
--   3. Creates batch_recording_views table + batch_log_recording_watch RPC
--   4. Implements recalculate_batch_credits + triggers on attendance,
--      assignment_submissions, exam_attempts, and session_progress
--   5. Upgrades batch_is_certificate_eligible (credits + min_attendance + mandatory items)
--   6. Upgrades close-out & nightly reconcile cron jobs (auto-absent after live end + grace)
--   7. Adds student credit detail, instructor/admin excuse decision, credit override,
--      rule-change impact preview & batch-wide recalculation RPCs
-- ==============================================================================

-- 1. Schema additions (optional recording credit & calculation reason text)
ALTER TABLE public.batches
    ADD COLUMN IF NOT EXISTS recording_partial_credit_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS recording_partial_credit_percent NUMERIC(5, 2) NOT NULL DEFAULT 25
        CHECK (recording_partial_credit_percent >= 0 AND recording_partial_credit_percent <= 100),
    ADD COLUMN IF NOT EXISTS recording_watch_window_days INT NOT NULL DEFAULT 7
        CHECK (recording_watch_window_days >= 1);

ALTER TABLE public.live_sessions
    ADD COLUMN IF NOT EXISTS recording_url TEXT;

ALTER TABLE public.batch_credit_ledger
    ADD COLUMN IF NOT EXISTS calculation_detail TEXT;

-- 2. Recording watch log (only used when batch.recording_partial_credit_enabled = TRUE)
CREATE TABLE IF NOT EXISTS public.batch_recording_views (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_item_id UUID NOT NULL REFERENCES public.batch_items(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    watched_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_batch_recording_view UNIQUE (batch_item_id, student_id)
);

ALTER TABLE public.batch_recording_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read and log own recording views" ON public.batch_recording_views;
CREATE POLICY "Students read and log own recording views"
    ON public.batch_recording_views FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            WHERE bi.id = batch_recording_views.batch_item_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );

-- 3. Core internal recalculation engine (idempotent UPSERT into batch_credit_ledger)
CREATE OR REPLACE FUNCTION public._recalculate_batch_credits_internal(
    p_batch_id UUID,
    p_student_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_item RECORD;
    v_existing public.batch_credit_ledger%ROWTYPE;
    v_awarded NUMERIC(10, 2);
    v_reason TEXT;
    v_detail TEXT;
    v_att public.attendance%ROWTYPE;
    v_excuse_approved BOOLEAN;
    v_rec_watched TIMESTAMPTZ;
    v_sub public.assignment_submissions%ROWTYPE;
    v_asg public.assignments%ROWTYPE;
    v_days_late INT;
    v_penalty_pct NUMERIC;
    v_base_pct NUMERIC;
    v_exam_attempt public.exam_attempts%ROWTYPE;
    v_sess_completed BOOLEAN;
    v_total_earned NUMERIC(10, 2) := 0;
    v_effective_max NUMERIC(10, 2) := 0;
    v_live_total INT := 0;
    v_live_points NUMERIC := 0;
    v_att_pct NUMERIC := 100;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RETURN jsonb_build_object('error', 'Batch not found');
    END IF;

    FOR v_item IN
        SELECT * FROM public.batch_items
        WHERE batch_id = p_batch_id
        ORDER BY opens_at ASC, sort_order ASC
    LOOP
        SELECT * INTO v_existing
        FROM public.batch_credit_ledger
        WHERE batch_item_id = v_item.id AND student_id = p_student_id;

        -- Preserve manual admin/instructor overrides unless deleted
        IF v_existing.id IS NOT NULL
           AND v_existing.reason = 'override'
           AND v_existing.source IN ('admin', 'instructor') THEN
            UPDATE public.batch_credit_ledger
            SET credits_max = v_item.credits_max,
                updated_at = v_ts
            WHERE id = v_existing.id;
            CONTINUE;
        END IF;

        v_awarded := NULL;
        v_reason := NULL;
        v_detail := NULL;

        IF v_item.kind = 'live_class' THEN
            SELECT EXISTS (
                SELECT 1 FROM public.batch_excuse_requests er
                WHERE er.batch_item_id = v_item.id
                  AND er.student_id = p_student_id
                  AND er.status = 'approved'
            ) INTO v_excuse_approved;

            SELECT * INTO v_att
            FROM public.attendance
            WHERE live_session_id = v_item.ref_id AND student_id = p_student_id
            LIMIT 1;

            IF v_excuse_approved OR v_att.status::text = 'excused' THEN
                v_awarded := 0;
                v_reason := 'excused';
                v_detail := 'Excused (excluded from max)';
            ELSIF v_att.status::text = 'present' THEN
                v_awarded := v_item.credits_max;
                v_reason := 'present';
                v_detail := 'Present (100%)';
            ELSIF v_att.status::text = 'late' THEN
                v_awarded := ROUND(v_item.credits_max * 0.50, 2);
                v_reason := 'late';
                v_detail := 'Late join (50%)';
            ELSE
                v_rec_watched := NULL;
                IF COALESCE(v_batch.recording_partial_credit_enabled, FALSE) = TRUE THEN
                    SELECT rv.watched_at INTO v_rec_watched
                    FROM public.batch_recording_views rv
                    WHERE rv.batch_item_id = v_item.id AND rv.student_id = p_student_id;
                END IF;

                IF v_rec_watched IS NOT NULL
                   AND v_rec_watched <= (COALESCE(v_item.closes_at, v_item.opens_at) + make_interval(days => GREATEST(1, COALESCE(v_batch.recording_watch_window_days, 7)))) THEN
                    v_awarded := ROUND(v_item.credits_max * (GREATEST(0, COALESCE(v_batch.recording_partial_credit_percent, 25)) / 100.0), 2);
                    v_reason := 'late';
                    v_detail := 'Watched recording (' || COALESCE(v_batch.recording_partial_credit_percent, 25) || '%)';
                ELSIF v_att.status::text = 'absent'
                   OR (v_item.closes_at IS NOT NULL AND v_ts > (v_item.closes_at + INTERVAL '15 minutes')) THEN
                    v_awarded := 0;
                    v_reason := 'absent';
                    v_detail := 'Absent';
                END IF;
            END IF;

        ELSIF v_item.kind = 'assignment' THEN
            SELECT * INTO v_asg FROM public.assignments WHERE id = v_item.ref_id;
            SELECT * INTO v_sub
            FROM public.assignment_submissions
            WHERE assignment_id = v_item.ref_id AND student_id = p_student_id
            LIMIT 1;

            IF v_sub.id IS NULL THEN
                IF v_item.closes_at IS NOT NULL
                   AND (v_item.closes_at + make_interval(days => GREATEST(0, COALESCE(v_batch.late_cutoff_days, 0)))) <= v_ts THEN
                    v_awarded := 0;
                    v_reason := 'missed';
                    v_detail := 'Missed';
                END IF;
            ELSE
                v_days_late := 0;
                IF v_item.closes_at IS NOT NULL AND v_sub.submitted_at > v_item.closes_at THEN
                    v_days_late := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_sub.submitted_at - v_item.closes_at)) / 86400.0)::INT);
                END IF;

                IF v_days_late > COALESCE(v_batch.late_cutoff_days, 0) THEN
                    v_awarded := 0;
                    v_reason := 'missed';
                    v_detail := 'Submitted after late cutoff';
                ELSIF v_sub.marks_obtained IS NOT NULL THEN
                    v_base_pct := LEAST(1, GREATEST(0, v_sub.marks_obtained::numeric / GREATEST(1, COALESCE(v_asg.max_marks, 100)::numeric)));
                    v_penalty_pct := LEAST(100, v_days_late * GREATEST(0, COALESCE(v_batch.late_penalty_percent_per_day, 0)));
                    v_awarded := ROUND(v_item.credits_max * v_base_pct * GREATEST(0, (100 - v_penalty_pct) / 100.0), 2);
                    v_reason := CASE WHEN v_days_late > 0 THEN 'submitted_late' ELSE 'graded' END;
                    v_detail := CASE
                        WHEN v_days_late > 0 THEN
                            'Late by ' || v_days_late || ' day' || CASE WHEN v_days_late = 1 THEN '' ELSE 's' END || ', -' || ROUND(v_penalty_pct, 0) || '%'
                        ELSE
                            'Graded (' || v_sub.marks_obtained || '/' || COALESCE(v_asg.max_marks, 100) || ')'
                    END;
                ELSE
                    v_awarded := 0;
                    v_reason := CASE WHEN v_days_late > 0 THEN 'submitted_late' ELSE 'submitted' END;
                    v_detail := CASE
                        WHEN v_days_late > 0 THEN 'Submitted late by ' || v_days_late || ' day(s) — awaiting grading'
                        ELSE 'Submitted — awaiting grading'
                    END;
                END IF;
            END IF;

        ELSIF v_item.kind = 'exam' THEN
            SELECT * INTO v_exam_attempt
            FROM public.exam_attempts
            WHERE exam_id = v_item.ref_id
              AND student_id = p_student_id
              AND status::text IN ('submitted', 'evaluated')
            ORDER BY score DESC NULLS LAST, submitted_at DESC
            LIMIT 1;

            IF v_exam_attempt.id IS NULL THEN
                IF v_item.closes_at IS NOT NULL AND v_item.closes_at <= v_ts THEN
                    v_awarded := 0;
                    v_reason := 'missed';
                    v_detail := 'Missed';
                END IF;
            ELSE
                v_base_pct := LEAST(1, GREATEST(0, COALESCE(v_exam_attempt.score, 0)::numeric / GREATEST(1, COALESCE(v_exam_attempt.total_marks, 100)::numeric)));
                v_awarded := ROUND(v_item.credits_max * v_base_pct, 2);
                v_reason := 'graded';
                v_detail := CASE
                    WHEN COALESCE(v_exam_attempt.is_passed, FALSE) THEN
                        'Passed exam (' || COALESCE(v_exam_attempt.score, 0) || '/' || COALESCE(v_exam_attempt.total_marks, 0) || ')'
                    ELSE
                        'Below exam pass mark (' || COALESCE(v_exam_attempt.score, 0) || '/' || COALESCE(v_exam_attempt.total_marks, 0) || ')'
                END;
            END IF;

        ELSIF v_item.kind = 'lesson' THEN
            IF COALESCE(v_item.credits_max, 0) > 0 THEN
                SELECT EXISTS (
                    SELECT 1 FROM public.session_progress sp
                    WHERE sp.session_id = v_item.ref_id
                      AND sp.student_id = p_student_id
                      AND sp.is_completed = TRUE
                ) INTO v_sess_completed;

                IF v_sess_completed THEN
                    v_awarded := v_item.credits_max;
                    v_reason := 'present';
                    v_detail := 'Lesson completed';
                END IF;
            END IF;
        END IF;

        IF v_reason IS NOT NULL THEN
            INSERT INTO public.batch_credit_ledger (
                batch_id, student_id, batch_item_id, credits_awarded, credits_max, reason, source, calculation_detail, updated_at
            ) VALUES (
                p_batch_id, p_student_id, v_item.id, COALESCE(v_awarded, 0), v_item.credits_max, v_reason, 'system', v_detail, v_ts
            )
            ON CONFLICT (batch_item_id, student_id) DO UPDATE
            SET credits_awarded = EXCLUDED.credits_awarded,
                credits_max = EXCLUDED.credits_max,
                reason = EXCLUDED.reason,
                source = 'system',
                calculation_detail = EXCLUDED.calculation_detail,
                updated_at = v_ts;
        END IF;
    END LOOP;

    SELECT
        COALESCE(SUM(l.credits_awarded) FILTER (WHERE l.reason <> 'excused'), 0),
        COALESCE(SUM(bi.credits_max) FILTER (WHERE COALESCE(l.reason, '') <> 'excused'), 0)
    INTO v_total_earned, v_effective_max
    FROM public.batch_items bi
    LEFT JOIN public.batch_credit_ledger l
        ON l.batch_item_id = bi.id AND l.student_id = p_student_id
    WHERE bi.batch_id = p_batch_id;

    SELECT
        COUNT(*) FILTER (WHERE COALESCE(l.reason, a.status::text) <> 'excused'),
        COALESCE(SUM(
            CASE COALESCE(l.reason, a.status::text)
                WHEN 'present' THEN 100
                WHEN 'late' THEN 50
                ELSE 0
            END
        ) FILTER (WHERE COALESCE(l.reason, a.status::text) <> 'excused'), 0)
    INTO v_live_total, v_live_points
    FROM public.batch_items bi
    LEFT JOIN public.attendance a ON a.live_session_id = bi.ref_id AND a.student_id = p_student_id
    LEFT JOIN public.batch_credit_ledger l ON l.batch_item_id = bi.id AND l.student_id = p_student_id
    WHERE bi.batch_id = p_batch_id AND bi.kind = 'live_class';

    IF v_live_total > 0 THEN
        v_att_pct := ROUND(v_live_points / v_live_total, 1);
    END IF;

    RETURN jsonb_build_object(
        'batch_id', p_batch_id,
        'student_id', p_student_id,
        'earned_credits', v_total_earned,
        'effective_max', v_effective_max,
        'pass_credits', v_batch.pass_credits,
        'attendance_percent', v_att_pct,
        'eligible', public.batch_is_certificate_eligible(p_batch_id, p_student_id)
    );
END;
$$;

-- Public callable RPC (recalculates one student or entire batch)
CREATE OR REPLACE FUNCTION public.recalculate_batch_credits(
    p_batch_id UUID,
    p_student_id UUID DEFAULT NULL,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_enr RECORD;
    v_count INT := 0;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF v_uid IS NOT NULL AND NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
        OR (p_student_id = v_uid AND public.is_batch_member(p_batch_id, v_uid))
    ) THEN
        RAISE EXCEPTION 'Forbidden';
    END IF;

    IF p_student_id IS NOT NULL THEN
        RETURN public._recalculate_batch_credits_internal(p_batch_id, p_student_id, v_ts);
    END IF;

    FOR v_enr IN
        SELECT student_id FROM public.batch_enrollments
        WHERE batch_id = p_batch_id AND status IN ('confirmed', 'completed')
    LOOP
        PERFORM public._recalculate_batch_credits_internal(p_batch_id, v_enr.student_id, v_ts);
        v_count := v_count + 1;
    END LOOP;

    RETURN jsonb_build_object('success', TRUE, 'batch_id', p_batch_id, 'students_recalculated', v_count);
END;
$$;

REVOKE ALL ON FUNCTION public.recalculate_batch_credits(UUID, UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recalculate_batch_credits(UUID, UUID, TIMESTAMPTZ) TO authenticated;

-- 4. Upgrade batch_is_certificate_eligible to enforce pass_credits + min_attendance_percent + mandatory items
CREATE OR REPLACE FUNCTION public.batch_is_certificate_eligible(
    p_batch_id UUID,
    p_student_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_batch public.batches%ROWTYPE;
    v_enr public.batch_enrollments%ROWTYPE;
    v_total_credits NUMERIC := 0;
    v_live_total INT := 0;
    v_live_points NUMERIC := 0;
    v_attendance_pct NUMERIC := 100;
    v_mandatory_unmet INT := 0;
BEGIN
    IF p_batch_id IS NULL OR p_student_id IS NULL THEN
        RETURN FALSE;
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RETURN FALSE;
    END IF;

    SELECT * INTO v_enr
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND student_id = p_student_id;

    IF v_enr.id IS NULL OR v_enr.status NOT IN ('confirmed', 'completed') THEN
        RETURN FALSE;
    END IF;

    SELECT COALESCE(SUM(l.credits_awarded), 0) INTO v_total_credits
    FROM public.batch_credit_ledger l
    WHERE l.batch_id = p_batch_id
      AND l.student_id = p_student_id
      AND l.reason <> 'excused';

    IF v_total_credits < COALESCE(v_batch.pass_credits, 0) THEN
        RETURN FALSE;
    END IF;

    IF v_batch.min_attendance_percent IS NOT NULL THEN
        SELECT
            COUNT(*) FILTER (WHERE COALESCE(l.reason, a.status::text) <> 'excused'),
            COALESCE(SUM(
                CASE COALESCE(l.reason, a.status::text)
                    WHEN 'present' THEN 100
                    WHEN 'late' THEN 50
                    ELSE 0
                END
            ) FILTER (WHERE COALESCE(l.reason, a.status::text) <> 'excused'), 0)
        INTO v_live_total, v_live_points
        FROM public.batch_items bi
        LEFT JOIN public.attendance a ON a.live_session_id = bi.ref_id AND a.student_id = p_student_id
        LEFT JOIN public.batch_credit_ledger l ON l.batch_item_id = bi.id AND l.student_id = p_student_id
        WHERE bi.batch_id = p_batch_id AND bi.kind = 'live_class';

        IF v_live_total > 0 THEN
            v_attendance_pct := v_live_points / v_live_total;
            IF v_attendance_pct < v_batch.min_attendance_percent THEN
                RETURN FALSE;
            END IF;
        END IF;
    END IF;

    -- Every mandatory item must be passed / completed
    SELECT COUNT(*)::int INTO v_mandatory_unmet
    FROM public.batch_items bi
    WHERE bi.batch_id = p_batch_id
      AND bi.is_mandatory = TRUE
      AND NOT (
          (bi.kind = 'exam' AND EXISTS (
              SELECT 1 FROM public.exam_attempts ea
              WHERE ea.exam_id = bi.ref_id AND ea.student_id = p_student_id AND ea.is_passed = TRUE
          ))
          OR (bi.kind = 'assignment' AND EXISTS (
              SELECT 1 FROM public.assignment_submissions sub
              JOIN public.assignments a ON a.id = sub.assignment_id
              WHERE sub.assignment_id = bi.ref_id
                AND sub.student_id = p_student_id
                AND (
                    (sub.marks_obtained IS NOT NULL AND sub.marks_obtained >= COALESCE(a.passing_marks, 0))
                    OR EXISTS (
                        SELECT 1 FROM public.batch_credit_ledger l
                        WHERE l.batch_item_id = bi.id AND l.student_id = p_student_id AND l.credits_awarded > 0
                    )
                )
          ))
          OR (bi.kind = 'live_class' AND EXISTS (
              SELECT 1 FROM public.attendance a
              WHERE a.live_session_id = bi.ref_id
                AND a.student_id = p_student_id
                AND a.status::text IN ('present', 'late', 'excused')
          ))
          OR (bi.kind = 'lesson' AND EXISTS (
              SELECT 1 FROM public.session_progress sp
              WHERE sp.session_id = bi.ref_id AND sp.student_id = p_student_id AND sp.is_completed = TRUE
          ))
      );

    IF v_mandatory_unmet > 0 THEN
        RETURN FALSE;
    END IF;

    RETURN TRUE;
END;
$$;

-- 5. Automatic Triggers so attendance, Meet import, check-in, assignment grading, exam grading,
--    and lesson completions immediately keep batch_credit_ledger up to date
CREATE OR REPLACE FUNCTION public._trg_attendance_recalc_credits()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_batch_id UUID;
BEGIN
    SELECT batch_id INTO v_batch_id FROM public.live_sessions WHERE id = NEW.live_session_id;
    IF v_batch_id IS NOT NULL THEN
        PERFORM public._recalculate_batch_credits_internal(v_batch_id, NEW.student_id, timezone('utc'::text, now()));
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_attendance_recalc_batch_credits ON public.attendance;
CREATE TRIGGER trg_attendance_recalc_batch_credits
    AFTER INSERT OR UPDATE ON public.attendance
    FOR EACH ROW
    EXECUTE FUNCTION public._trg_attendance_recalc_credits();

CREATE OR REPLACE FUNCTION public._trg_asg_sub_recalc_credits()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_batch_id UUID;
BEGIN
    SELECT batch_id INTO v_batch_id FROM public.assignments WHERE id = NEW.assignment_id;
    IF v_batch_id IS NOT NULL THEN
        PERFORM public._recalculate_batch_credits_internal(v_batch_id, NEW.student_id, timezone('utc'::text, now()));
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_asg_sub_recalc_batch_credits ON public.assignment_submissions;
CREATE TRIGGER trg_asg_sub_recalc_batch_credits
    AFTER INSERT OR UPDATE ON public.assignment_submissions
    FOR EACH ROW
    EXECUTE FUNCTION public._trg_asg_sub_recalc_credits();

CREATE OR REPLACE FUNCTION public._trg_exam_attempt_recalc_credits()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_batch_id UUID;
BEGIN
    SELECT batch_id INTO v_batch_id FROM public.examinations WHERE id = NEW.exam_id;
    IF v_batch_id IS NOT NULL THEN
        PERFORM public._recalculate_batch_credits_internal(v_batch_id, NEW.student_id, timezone('utc'::text, now()));
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_exam_attempt_recalc_batch_credits ON public.exam_attempts;
CREATE TRIGGER trg_exam_attempt_recalc_batch_credits
    AFTER INSERT OR UPDATE ON public.exam_attempts
    FOR EACH ROW
    EXECUTE FUNCTION public._trg_exam_attempt_recalc_credits();

CREATE OR REPLACE FUNCTION public._trg_session_progress_recalc_credits()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_bi RECORD;
BEGIN
    FOR v_bi IN
        SELECT DISTINCT batch_id FROM public.batch_items
        WHERE kind = 'lesson' AND ref_id = NEW.session_id
    LOOP
        PERFORM public._recalculate_batch_credits_internal(v_bi.batch_id, NEW.student_id, timezone('utc'::text, now()));
    END LOOP;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_session_progress_recalc_batch_credits ON public.session_progress;
CREATE TRIGGER trg_session_progress_recalc_batch_credits
    AFTER INSERT OR UPDATE ON public.session_progress
    FOR EACH ROW
    EXECUTE FUNCTION public._trg_session_progress_recalc_credits();

-- 6. Upgrade close-out job (auto-absent after live end + 15m grace, plus missed ledger)
--    and nightly reconcile (full batch recalculation)
CREATE OR REPLACE FUNCTION public.batch_cron_close_items_tick(
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_run_id UUID;
    v_inserted INT := 0;
    v_absents INT := 0;
BEGIN
    IF NOT (auth.uid() IS NULL OR public.is_super_admin() OR public.is_admin()) THEN
        RAISE EXCEPTION 'Forbidden: Cron/Admin access required';
    END IF;

    INSERT INTO public.batch_scheduler_runs (job_name, started_at, status)
    VALUES ('batch_close_items_5m', timezone('utc'::text, now()), 'running')
    RETURNING id INTO v_run_id;

    BEGIN
        -- Write 'absent' in attendance for past-due live classes (after closes_at + 15m grace) with no attendance row
        WITH absent_live AS (
            INSERT INTO public.attendance (live_session_id, student_id, status, method, marked_at, remarks)
            SELECT bi.ref_id, be.student_id, 'absent'::public.attendance_status, 'system'::public.attendance_method, v_ts, 'Auto-marked absent after class window'
            FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            JOIN public.batch_enrollments be ON be.batch_id = b.id AND be.status = 'confirmed'
            WHERE b.status IN ('running', 'completed')
              AND bi.kind = 'live_class'
              AND bi.closes_at IS NOT NULL
              AND (bi.closes_at + INTERVAL '15 minutes') <= v_ts
              AND NOT EXISTS (
                  SELECT 1 FROM public.attendance a
                  WHERE a.live_session_id = bi.ref_id AND a.student_id = be.student_id
              )
            ON CONFLICT (live_session_id, student_id) DO NOTHING
            RETURNING id
        )
        SELECT COUNT(*) INTO v_absents FROM absent_live;

        -- Write 'missed' = 0 for past-due items without submission/attendance
        WITH closed_targets AS (
            SELECT
                bi.id AS batch_item_id,
                bi.batch_id,
                bi.credits_max,
                be.student_id
            FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            JOIN public.batch_enrollments be ON be.batch_id = b.id AND be.status = 'confirmed'
            WHERE b.status IN ('running', 'completed')
              AND bi.kind IN ('live_class', 'assignment', 'exam')
              AND bi.closes_at IS NOT NULL
              AND (
                  CASE
                      WHEN bi.kind = 'assignment'
                          THEN (bi.closes_at + make_interval(days => GREATEST(0, COALESCE(b.late_cutoff_days, 0)))) <= v_ts
                      ELSE bi.closes_at <= v_ts
                  END
              )
              AND NOT EXISTS (
                  SELECT 1 FROM public.batch_credit_ledger l
                  WHERE l.batch_item_id = bi.id AND l.student_id = be.student_id
              )
              AND NOT (
                  bi.kind = 'live_class'
                  AND EXISTS (
                      SELECT 1 FROM public.attendance a
                      WHERE a.live_session_id = bi.ref_id
                        AND a.student_id = be.student_id
                        AND a.status::text IN ('present', 'late', 'excused')
                  )
              )
              AND NOT (
                  bi.kind = 'assignment'
                  AND EXISTS (
                      SELECT 1 FROM public.assignment_submissions s
                      WHERE s.assignment_id = bi.ref_id
                        AND s.student_id = be.student_id
                        AND s.status::text IN ('submitted', 'under_review', 'evaluated', 'late')
                  )
              )
              AND NOT (
                  bi.kind = 'exam'
                  AND EXISTS (
                      SELECT 1 FROM public.exam_attempts ea
                      WHERE ea.exam_id = bi.ref_id
                        AND ea.student_id = be.student_id
                        AND ea.status::text IN ('submitted', 'evaluated')
                  )
              )
        ),
        ins AS (
            INSERT INTO public.batch_credit_ledger (
                batch_id, student_id, batch_item_id, credits_awarded, credits_max, reason, source, calculation_detail, updated_at
            )
            SELECT
                ct.batch_id, ct.student_id, ct.batch_item_id, 0, ct.credits_max, 'missed', 'system', 'Missed', v_ts
            FROM closed_targets ct
            ON CONFLICT (batch_item_id, student_id) DO NOTHING
            RETURNING id
        )
        SELECT COUNT(*) INTO v_inserted FROM ins;

        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'success',
            rows_affected = COALESCE(v_inserted, 0) + COALESCE(v_absents, 0)
        WHERE id = v_run_id;

        RETURN jsonb_build_object(
            'run_id', v_run_id,
            'status', 'success',
            'rows_affected', COALESCE(v_inserted, 0) + COALESCE(v_absents, 0)
        );
    EXCEPTION WHEN OTHERS THEN
        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'failed',
            error = LEFT(SQLERRM, 500)
        WHERE id = v_run_id;
        RAISE;
    END;
END;
$$;

CREATE OR REPLACE FUNCTION public.batch_cron_nightly_reconcile(
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_run_id UUID;
    v_count INT := 0;
    v_res JSONB;
    v_row RECORD;
BEGIN
    IF NOT (auth.uid() IS NULL OR public.is_super_admin() OR public.is_admin()) THEN
        RAISE EXCEPTION 'Forbidden: Cron/Admin access required';
    END IF;

    INSERT INTO public.batch_scheduler_runs (job_name, started_at, status)
    VALUES ('batch_nightly_reconcile', timezone('utc'::text, now()), 'running')
    RETURNING id INTO v_run_id;

    BEGIN
        v_res := public.batch_cron_close_items_tick(v_ts);
        v_count := COALESCE((v_res->>'rows_affected')::INT, 0);

        FOR v_row IN
            SELECT be.batch_id, be.student_id
            FROM public.batch_enrollments be
            JOIN public.batches b ON b.id = be.batch_id
            WHERE b.status IN ('running', 'completed')
              AND be.status IN ('confirmed', 'completed')
        LOOP
            PERFORM public._recalculate_batch_credits_internal(v_row.batch_id, v_row.student_id, v_ts);
            v_count := v_count + 1;
        END LOOP;

        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'success',
            rows_affected = v_count
        WHERE id = v_run_id;

        RETURN jsonb_build_object('run_id', v_run_id, 'status', 'success', 'rows_affected', v_count);
    EXCEPTION WHEN OTHERS THEN
        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()), status = 'failed', error = LEFT(SQLERRM, 500)
        WHERE id = v_run_id;
        RAISE;
    END;
END;
$$;

-- 7. Recording watch RPC (optional partial credit when enabled on batch)
CREATE OR REPLACE FUNCTION public.batch_log_recording_watch(
    p_batch_item_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_bi public.batch_items%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_bi FROM public.batch_items WHERE id = p_batch_item_id;
    IF v_bi.id IS NULL THEN
        RAISE EXCEPTION 'Batch item not found';
    END IF;

    IF NOT public.is_batch_member(v_bi.batch_id, v_uid) THEN
        RAISE EXCEPTION 'Forbidden: Confirmed batch membership required';
    END IF;

    INSERT INTO public.batch_recording_views (batch_item_id, student_id, watched_at)
    VALUES (p_batch_item_id, v_uid, v_ts)
    ON CONFLICT (batch_item_id, student_id) DO NOTHING;

    RETURN public._recalculate_batch_credits_internal(v_bi.batch_id, v_uid, v_ts);
END;
$$;

REVOKE ALL ON FUNCTION public.batch_log_recording_watch(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_log_recording_watch(UUID, TIMESTAMPTZ) TO authenticated;

-- 8. Instructor/Admin Excuse Decision + Audited Credit Override + Rule Change Recalc
CREATE OR REPLACE FUNCTION public.admin_decide_batch_excuse(
    p_excuse_id UUID,
    p_decision TEXT,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_er public.batch_excuse_requests%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_bi public.batch_items%ROWTYPE;
BEGIN
    SELECT * INTO v_er FROM public.batch_excuse_requests WHERE id = p_excuse_id FOR UPDATE;
    IF v_er.id IS NULL THEN
        RAISE EXCEPTION 'Excuse request not found';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_er.batch_id;
    IF NOT (
        public.is_super_admin()
        OR ((public.has_permission('batches.attendance') OR public.has_permission('batches.credits'))
            AND (public.is_assigned_admin(v_batch.course_id) OR public.is_assigned_instructor(v_batch.course_id)))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Attendance/Credits permission required';
    END IF;

    IF p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Decision must be approved or rejected';
    END IF;

    UPDATE public.batch_excuse_requests
    SET status = p_decision,
        decided_by = v_uid,
        decided_at = v_ts
    WHERE id = p_excuse_id;

    IF p_decision = 'approved' THEN
        SELECT * INTO v_bi FROM public.batch_items WHERE id = v_er.batch_item_id;
        IF v_bi.kind = 'live_class' THEN
            INSERT INTO public.attendance (live_session_id, student_id, status, method, marked_at, marked_by, remarks)
            VALUES (v_bi.ref_id, v_er.student_id, 'excused'::public.attendance_status, 'manual'::public.attendance_method, v_ts, v_uid, 'Excuse approved')
            ON CONFLICT (live_session_id, student_id) DO UPDATE
            SET status = 'excused'::public.attendance_status,
                marked_at = v_ts,
                marked_by = v_uid,
                remarks = 'Excuse approved';
        END IF;
    END IF;

    PERFORM public._recalculate_batch_credits_internal(v_er.batch_id, v_er.student_id, v_ts);

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
        v_er.student_id,
        'Excuse Request ' || INITCAP(p_decision),
        'Your excuse request for batch "' || v_batch.name || '" has been ' || p_decision || '.',
        'info'::public.notification_type,
        '/student/batches/' || v_batch.id::text
    );

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_excuse_' || p_decision,
        'batch_excuse_request',
        p_excuse_id,
        jsonb_build_object('batch_id', v_er.batch_id, 'student_id', v_er.student_id, 'batch_item_id', v_er.batch_item_id)
    );

    RETURN jsonb_build_object('success', TRUE, 'status', p_decision);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_decide_batch_excuse(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_decide_batch_excuse(UUID, TEXT, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_override_batch_credit(
    p_batch_id UUID,
    p_student_id UUID,
    p_batch_item_id UUID,
    p_new_credits NUMERIC,
    p_reason TEXT,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_bi public.batch_items%ROWTYPE;
    v_clean_reason TEXT := NULLIF(TRIM(COALESCE(p_reason, '')), '');
    v_source TEXT := 'admin';
    v_old NUMERIC(10, 2);
    v_ledger public.batch_credit_ledger%ROWTYPE;
BEGIN
    IF v_clean_reason IS NULL THEN
        RAISE EXCEPTION 'OVERRIDE_REASON_REQUIRED: Reason is required for manual credit override.';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    SELECT * INTO v_bi FROM public.batch_items WHERE id = p_batch_item_id AND batch_id = p_batch_id;
    IF v_batch.id IS NULL OR v_bi.id IS NULL THEN
        RAISE EXCEPTION 'Batch item not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.credits')
            AND (public.is_assigned_admin(v_batch.course_id) OR public.is_assigned_instructor(v_batch.course_id)))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Credits permission required';
    END IF;

    IF public.is_assigned_instructor(v_batch.course_id) AND NOT public.is_super_admin() AND NOT public.is_assigned_admin(v_batch.course_id) THEN
        v_source := 'instructor';
    END IF;

    SELECT credits_awarded INTO v_old
    FROM public.batch_credit_ledger
    WHERE batch_item_id = p_batch_item_id AND student_id = p_student_id;

    INSERT INTO public.batch_credit_ledger (
        batch_id, student_id, batch_item_id, credits_awarded, credits_max, reason, source, calculation_detail, updated_at
    ) VALUES (
        p_batch_id, p_student_id, p_batch_item_id, GREATEST(0, p_new_credits), v_bi.credits_max, 'override', v_source, 'Manual override: ' || v_clean_reason, v_ts
    )
    ON CONFLICT (batch_item_id, student_id) DO UPDATE
    SET credits_awarded = GREATEST(0, p_new_credits),
        reason = 'override',
        source = v_source,
        calculation_detail = 'Manual override: ' || v_clean_reason,
        updated_at = v_ts
    RETURNING * INTO v_ledger;

    INSERT INTO public.batch_credit_audit (ledger_id, old_value, new_value, changed_by, reason, changed_at)
    VALUES (v_ledger.id, v_old, GREATEST(0, p_new_credits), v_uid, v_clean_reason, v_ts);

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_credit_overridden',
        'batch_credit_ledger',
        v_ledger.id,
        jsonb_build_object(
            'batch_id', p_batch_id,
            'student_id', p_student_id,
            'batch_item_id', p_batch_item_id,
            'old_value', v_old,
            'new_value', GREATEST(0, p_new_credits),
            'reason', v_clean_reason
        )
    );

    RETURN jsonb_build_object('success', TRUE, 'ledger_id', v_ledger.id, 'new_credits', GREATEST(0, p_new_credits));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_override_batch_credit(UUID, UUID, UUID, NUMERIC, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_override_batch_credit(UUID, UUID, UUID, NUMERIC, TEXT, TIMESTAMPTZ) TO authenticated;

-- 9. Rule change impact count & batch-wide recalculation + log
CREATE OR REPLACE FUNCTION public.admin_update_batch_credit_rules(
    p_batch_id UUID,
    p_pass_credits NUMERIC DEFAULT NULL,
    p_item_id UUID DEFAULT NULL,
    p_item_credits_max NUMERIC DEFAULT NULL,
    p_recording_enabled BOOLEAN DEFAULT NULL,
    p_recording_percent NUMERIC DEFAULT NULL,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_enr RECORD;
    v_affected INT := 0;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id FOR UPDATE;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_batch.course_id))
        OR (public.has_permission('batches.credits') AND public.is_assigned_admin(v_batch.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    IF p_pass_credits IS NOT NULL THEN
        UPDATE public.batches
        SET pass_credits = GREATEST(0, p_pass_credits),
            updated_at = v_ts
        WHERE id = p_batch_id;
    END IF;

    IF p_recording_enabled IS NOT NULL OR p_recording_percent IS NOT NULL THEN
        UPDATE public.batches
        SET recording_partial_credit_enabled = COALESCE(p_recording_enabled, recording_partial_credit_enabled),
            recording_partial_credit_percent = LEAST(100, GREATEST(0, COALESCE(p_recording_percent, recording_partial_credit_percent))),
            updated_at = v_ts
        WHERE id = p_batch_id;
    END IF;

    IF p_item_id IS NOT NULL AND p_item_credits_max IS NOT NULL THEN
        UPDATE public.batch_items
        SET credits_max = GREATEST(0, p_item_credits_max)
        WHERE id = p_item_id AND batch_id = p_batch_id;
    END IF;

    FOR v_enr IN
        SELECT student_id FROM public.batch_enrollments
        WHERE batch_id = p_batch_id AND status IN ('confirmed', 'completed')
    LOOP
        PERFORM public._recalculate_batch_credits_internal(p_batch_id, v_enr.student_id, v_ts);
        v_affected := v_affected + 1;
    END LOOP;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_credit_rules_recalculated',
        'batch',
        p_batch_id,
        jsonb_build_object(
            'pass_credits', p_pass_credits,
            'item_id', p_item_id,
            'item_credits_max', p_item_credits_max,
            'students_affected', v_affected
        )
    );

    RETURN jsonb_build_object('success', TRUE, 'students_affected', v_affected);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_batch_credit_rules(UUID, NUMERIC, UUID, NUMERIC, BOOLEAN, NUMERIC, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_batch_credit_rules(UUID, NUMERIC, UUID, NUMERIC, BOOLEAN, NUMERIC, TIMESTAMPTZ) TO authenticated;

-- 10. Student & Admin/Instructor Credits Detail Read RPCs
CREATE OR REPLACE FUNCTION public.get_student_batch_credits_detail(
    p_batch_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_summary JSONB;
    v_items JSONB;
    v_remaining NUMERIC := 0;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT public.is_batch_member(p_batch_id, v_uid) THEN
        RAISE EXCEPTION 'Forbidden: Confirmed batch membership required';
    END IF;

    v_summary := public._recalculate_batch_credits_internal(p_batch_id, v_uid, v_ts);

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'batch_item_id', bi.id,
        'kind', bi.kind,
        'ref_id', bi.ref_id,
        'title', bi.title,
        'opens_at', bi.opens_at,
        'closes_at', bi.closes_at,
        'credits_max', bi.credits_max,
        'is_mandatory', bi.is_mandatory,
        'credits_awarded', COALESCE(l.credits_awarded, 0),
        'reason', COALESCE(l.reason, 'pending'),
        'calculation_detail', COALESCE(l.calculation_detail, 'Upcoming / Open'),
        'source', COALESCE(l.source, 'system'),
        'excuse_status', (
            SELECT er.status FROM public.batch_excuse_requests er
            WHERE er.batch_item_id = bi.id AND er.student_id = v_uid
            ORDER BY er.created_at DESC LIMIT 1
        )
    ) ORDER BY bi.opens_at ASC, bi.sort_order ASC), '[]'::jsonb)
    INTO v_items
    FROM public.batch_items bi
    LEFT JOIN public.batch_credit_ledger l
        ON l.batch_item_id = bi.id AND l.student_id = v_uid
    WHERE bi.batch_id = p_batch_id;

    -- Potential remaining credits from items not yet graded/closed/missed/excused
    SELECT COALESCE(SUM(GREATEST(0, bi.credits_max - COALESCE(l.credits_awarded, 0))), 0)
    INTO v_remaining
    FROM public.batch_items bi
    LEFT JOIN public.batch_credit_ledger l
        ON l.batch_item_id = bi.id AND l.student_id = v_uid
    WHERE bi.batch_id = p_batch_id
      AND COALESCE(l.reason, '') NOT IN ('excused', 'absent', 'missed', 'graded');

    RETURN jsonb_build_object(
        'batch', to_jsonb(v_batch),
        'summary', v_summary,
        'remaining_earnable', v_remaining,
        'items', v_items
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_student_batch_credits_detail(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_batch_credits_detail(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_get_batch_credits_overview(
    p_batch_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_items JSONB;
    v_students JSONB;
    v_excuses JSONB;
    v_audits JSONB;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden: Batch staff access required';
    END IF;

    SELECT COALESCE(jsonb_agg(to_jsonb(bi.*) ORDER BY bi.opens_at ASC, bi.sort_order ASC), '[]'::jsonb)
    INTO v_items
    FROM public.batch_items bi
    WHERE bi.batch_id = p_batch_id;

    SELECT COALESCE(jsonb_agg(s_obj ORDER BY (s_obj->>'full_name') ASC), '[]'::jsonb)
    INTO v_students
    FROM (
        SELECT jsonb_build_object(
            'student_id', p.id,
            'full_name', p.full_name,
            'email', p.email,
            'enrollment_status', be.status,
            'earned_credits', COALESCE((
                SELECT SUM(l.credits_awarded) FROM public.batch_credit_ledger l
                WHERE l.batch_id = p_batch_id AND l.student_id = p.id AND l.reason <> 'excused'
            ), 0),
            'effective_max', COALESCE((
                SELECT SUM(bi.credits_max)
                FROM public.batch_items bi
                LEFT JOIN public.batch_credit_ledger l ON l.batch_item_id = bi.id AND l.student_id = p.id
                WHERE bi.batch_id = p_batch_id AND COALESCE(l.reason, '') <> 'excused'
            ), 0),
            'remaining_earnable', COALESCE((
                SELECT SUM(GREATEST(0, bi.credits_max - COALESCE(l.credits_awarded, 0)))
                FROM public.batch_items bi
                LEFT JOIN public.batch_credit_ledger l ON l.batch_item_id = bi.id AND l.student_id = p.id
                WHERE bi.batch_id = p_batch_id AND COALESCE(l.reason, '') NOT IN ('excused', 'absent', 'missed', 'graded')
            ), 0),
            'eligible', public.batch_is_certificate_eligible(p_batch_id, p.id),
            'ledger_rows', COALESCE((
                SELECT jsonb_agg(jsonb_build_object(
                    'ledger_id', l.id,
                    'batch_item_id', bi.id,
                    'title', bi.title,
                    'kind', bi.kind,
                    'credits_max', bi.credits_max,
                    'credits_awarded', COALESCE(l.credits_awarded, 0),
                    'reason', COALESCE(l.reason, 'pending'),
                    'calculation_detail', COALESCE(l.calculation_detail, 'Pending'),
                    'source', COALESCE(l.source, 'system')
                ) ORDER BY bi.opens_at ASC)
                FROM public.batch_items bi
                LEFT JOIN public.batch_credit_ledger l ON l.batch_item_id = bi.id AND l.student_id = p.id
                WHERE bi.batch_id = p_batch_id
            ), '[]'::jsonb)
        ) AS s_obj
        FROM public.batch_enrollments be
        JOIN public.profiles p ON p.id = be.student_id
        WHERE be.batch_id = p_batch_id
          AND be.status IN ('confirmed', 'completed')
    ) sub;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', er.id,
        'batch_item_id', er.batch_item_id,
        'item_title', bi.title,
        'student_id', er.student_id,
        'student_name', p.full_name,
        'student_email', p.email,
        'reason', er.reason,
        'status', er.status,
        'created_at', er.created_at
    ) ORDER BY er.created_at DESC), '[]'::jsonb)
    INTO v_excuses
    FROM public.batch_excuse_requests er
    JOIN public.batch_items bi ON bi.id = er.batch_item_id
    JOIN public.profiles p ON p.id = er.student_id
    WHERE er.batch_id = p_batch_id;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', ca.id,
        'ledger_id', ca.ledger_id,
        'student_id', l.student_id,
        'student_name', stu.full_name,
        'item_title', bi.title,
        'old_value', ca.old_value,
        'new_value', ca.new_value,
        'changed_by_name', actor.full_name,
        'reason', ca.reason,
        'changed_at', ca.changed_at
    ) ORDER BY ca.changed_at DESC), '[]'::jsonb)
    INTO v_audits
    FROM public.batch_credit_audit ca
    JOIN public.batch_credit_ledger l ON l.id = ca.ledger_id
    JOIN public.batch_items bi ON bi.id = l.batch_item_id
    JOIN public.profiles stu ON stu.id = l.student_id
    LEFT JOIN public.profiles actor ON actor.id = ca.changed_by
    WHERE l.batch_id = p_batch_id;

    RETURN jsonb_build_object(
        'server_time', v_ts,
        'batch', to_jsonb(v_batch),
        'items', v_items,
        'students', v_students,
        'excuses', v_excuses,
        'audits', v_audits
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_batch_credits_overview(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_batch_credits_overview(UUID, TIMESTAMPTZ) TO authenticated;
