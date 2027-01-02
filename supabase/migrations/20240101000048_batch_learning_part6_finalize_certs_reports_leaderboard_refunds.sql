-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 6)
-- Migration: 20240101000048_batch_learning_part6_finalize_certs_reports_leaderboard_refunds.sql
-- Additive-only:
--   1. Finalize batch (ends_on check, close-out + recalc, preview pass/fail & borderline,
--      confirm finalize, notify every student, reopen results with audit reason)
--   2. Batch certificate eligibility (is_batch_certificate_eligible requiring finalized_at
--      + pass rule), issue_batch_certificate, admin roster query, verify_certificate_public
--      returning batch metadata & credits
--   3. Reports dataset RPC (attendance per class, credits, seats & payments, waitlist, schedule)
--   4. Per-batch leaderboard by credits reusing leaderboard_snapshots + hide_names option
--   5. Batch cancellation & removal -> payment_audit 'refund_due', refund queue & manual
--      'mark refunded' with student notifications
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. ADDITIVE SCHEMA EXTENSIONS
-- ------------------------------------------------------------------------------
ALTER TABLE public.batches
    ADD COLUMN IF NOT EXISTS leaderboard_hide_names BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS reopen_reason TEXT,
    ADD COLUMN IF NOT EXISTS reopened_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS reopened_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS refund_status TEXT,
    ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS refunded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS refund_reference TEXT,
    ADD COLUMN IF NOT EXISTS refund_notes TEXT;

DO $$
BEGIN
    ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_refund_status_check;
    ALTER TABLE public.payments
        ADD CONSTRAINT payments_refund_status_check
        CHECK (refund_status IS NULL OR refund_status IN ('refund_due', 'refunded'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END
$$;

-- Backfill refund_status for any batch payments already flagged for refund follow-up
UPDATE public.payments
SET refund_status = 'refund_due'
WHERE batch_id IS NOT NULL
  AND COALESCE(refund_followup_needed, FALSE) = TRUE
  AND refund_status IS NULL;

-- Ensure leaderboard dependencies exist even if 000016_leaderboard.sql was not previously run
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS show_on_leaderboard BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS public.leaderboard_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope TEXT NOT NULL CHECK (scope IN ('course', 'overall', 'batch')),
    course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    rank BIGINT NOT NULL,
    week_start DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.leaderboard_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "No direct access to leaderboard snapshots" ON public.leaderboard_snapshots;
CREATE POLICY "No direct access to leaderboard snapshots"
    ON public.leaderboard_snapshots FOR ALL
    TO authenticated
    USING (FALSE)
    WITH CHECK (FALSE);

CREATE OR REPLACE FUNCTION public._leaderboard_display_name(
    p_full_name TEXT,
    p_show BOOLEAN
)
RETURNS TABLE (
    display_name TEXT,
    initials TEXT
)
LANGUAGE plpgsql
IMMUTABLE
AS $$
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
$$;

REVOKE ALL ON FUNCTION public._leaderboard_display_name(TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;

-- Extend leaderboard_snapshots to support scope = 'batch' & batch_id
DO $$
BEGIN
    ALTER TABLE public.leaderboard_snapshots DROP CONSTRAINT IF EXISTS leaderboard_snapshots_scope_check;
    ALTER TABLE public.leaderboard_snapshots
        ADD CONSTRAINT leaderboard_snapshots_scope_check
        CHECK (scope IN ('course', 'overall', 'batch'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END
$$;

ALTER TABLE public.leaderboard_snapshots
    ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE;

DROP INDEX IF EXISTS public.unique_leaderboard_snapshot_entry;
CREATE UNIQUE INDEX IF NOT EXISTS unique_leaderboard_snapshot_entry
    ON public.leaderboard_snapshots (
        scope,
        COALESCE(course_id, '00000000-0000-0000-0000-000000000000'::uuid),
        COALESCE(batch_id, '00000000-0000-0000-0000-000000000000'::uuid),
        student_id,
        week_start
    );

CREATE INDEX IF NOT EXISTS idx_leaderboard_snapshots_batch_lookup
    ON public.leaderboard_snapshots (scope, batch_id, week_start)
    WHERE batch_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payments_refund_status
    ON public.payments (refund_status)
    WHERE batch_id IS NOT NULL AND refund_status IS NOT NULL;

-- ------------------------------------------------------------------------------
-- 2. INTERNAL HELPER: CLOSE-OUT PAST-DUE ITEMS FOR A SINGLE BATCH
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._batch_close_past_items_for_batch(
    p_batch_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_item RECORD;
    v_enr RECORD;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RETURN;
    END IF;

    -- Close out past-due assignments & exams without submissions/attempts as 'missed' = 0
    FOR v_item IN
        SELECT bi.*
        FROM public.batch_items bi
        WHERE bi.batch_id = p_batch_id
          AND bi.closes_at IS NOT NULL
          AND bi.closes_at < v_ts
          AND bi.kind IN ('assignment', 'exam')
    LOOP
        FOR v_enr IN
            SELECT be.student_id
            FROM public.batch_enrollments be
            WHERE be.batch_id = p_batch_id AND be.status IN ('confirmed', 'completed')
        LOOP
            IF NOT EXISTS (
                SELECT 1 FROM public.batch_credit_ledger l
                WHERE l.batch_item_id = v_item.id AND l.student_id = v_enr.student_id
            ) THEN
                IF v_item.kind = 'assignment' AND NOT EXISTS (
                    SELECT 1 FROM public.assignment_submissions s
                    WHERE s.assignment_id = v_item.ref_id AND s.student_id = v_enr.student_id
                ) THEN
                    INSERT INTO public.batch_credit_ledger (
                        batch_id, student_id, batch_item_id, credits_awarded, credits_max,
                        reason, calculation_detail, source, updated_at
                    ) VALUES (
                        p_batch_id, v_enr.student_id, v_item.id, 0, v_item.credits_max,
                        'missed', 'Deadline passed without submission: 0 credits', 'system', v_ts
                    )
                    ON CONFLICT (batch_item_id, student_id) DO NOTHING;
                ELSIF v_item.kind = 'exam' AND NOT EXISTS (
                    SELECT 1 FROM public.exam_attempts ea
                    WHERE ea.exam_id = v_item.ref_id AND ea.student_id = v_enr.student_id
                ) THEN
                    INSERT INTO public.batch_credit_ledger (
                        batch_id, student_id, batch_item_id, credits_awarded, credits_max,
                        reason, calculation_detail, source, updated_at
                    ) VALUES (
                        p_batch_id, v_enr.student_id, v_item.id, 0, v_item.credits_max,
                        'missed', 'Exam window closed without attempt: 0 credits', 'system', v_ts
                    )
                    ON CONFLICT (batch_item_id, student_id) DO NOTHING;
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    -- Close out ended live classes (+ late grace) without attendance rows as 'absent' = 0
    FOR v_item IN
        SELECT bi.*
        FROM public.batch_items bi
        WHERE bi.batch_id = p_batch_id
          AND bi.kind = 'live_class'
          AND COALESCE(bi.closes_at, bi.opens_at + interval '2 hours')
              + make_interval(mins => COALESCE(v_batch.late_after_minutes, 10)) < v_ts
    LOOP
        FOR v_enr IN
            SELECT be.student_id
            FROM public.batch_enrollments be
            WHERE be.batch_id = p_batch_id AND be.status IN ('confirmed', 'completed')
        LOOP
            IF NOT EXISTS (
                SELECT 1 FROM public.attendance a
                WHERE a.live_session_id = v_item.ref_id AND a.student_id = v_enr.student_id
            ) AND NOT EXISTS (
                SELECT 1 FROM public.batch_credit_ledger l
                WHERE l.batch_item_id = v_item.id AND l.student_id = v_enr.student_id
            ) THEN
                INSERT INTO public.batch_credit_ledger (
                    batch_id, student_id, batch_item_id, credits_awarded, credits_max,
                    reason, calculation_detail, source, updated_at
                ) VALUES (
                    p_batch_id, v_enr.student_id, v_item.id, 0, v_item.credits_max,
                    'absent', 'Live class ended without attendance: 0 credits (Absent)', 'system', v_ts
                )
                ON CONFLICT (batch_item_id, student_id) DO NOTHING;
            END IF;
        END LOOP;
    END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public._batch_close_past_items_for_batch(UUID, TIMESTAMPTZ) FROM PUBLIC;

-- ------------------------------------------------------------------------------
-- 3. BATCH CERTIFICATE ELIGIBILITY (REQUIRES FINALIZED + PASS RULE)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._batch_student_passed_rules(
    p_batch_id UUID,
    p_student_id UUID
)
RETURNS TABLE (
    passed BOOLEAN,
    earned_credits NUMERIC,
    effective_max NUMERIC,
    attendance_percent NUMERIC,
    mandatory_unmet_count INT,
    mandatory_unmet_titles TEXT[]
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_batch public.batches%ROWTYPE;
    v_total_credits NUMERIC := 0;
    v_eff_max NUMERIC := 0;
    v_live_total INT := 0;
    v_live_points NUMERIC := 0;
    v_att_pct NUMERIC := 100;
    v_unmet_titles TEXT[] := ARRAY[]::TEXT[];
    v_unmet_count INT := 0;
    v_credits_ok BOOLEAN := FALSE;
    v_att_ok BOOLEAN := TRUE;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        passed := FALSE;
        earned_credits := 0;
        effective_max := 0;
        attendance_percent := 0;
        mandatory_unmet_count := 0;
        mandatory_unmet_titles := ARRAY[]::TEXT[];
        RETURN NEXT;
        RETURN;
    END IF;

    SELECT
        COALESCE(SUM(CASE WHEN l.reason = 'excused' THEN 0 ELSE l.credits_awarded END), 0),
        COALESCE(SUM(bi.credits_max) FILTER (WHERE COALESCE(l.reason, '') <> 'excused'), 0)
    INTO v_total_credits, v_eff_max
    FROM public.batch_items bi
    LEFT JOIN public.batch_credit_ledger l
        ON l.batch_item_id = bi.id AND l.student_id = p_student_id
    WHERE bi.batch_id = p_batch_id;

    v_credits_ok := v_total_credits >= COALESCE(v_batch.pass_credits, 0);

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
    ELSE
        v_att_pct := 100;
    END IF;

    IF v_batch.min_attendance_percent IS NOT NULL AND v_live_total > 0 THEN
        v_att_ok := v_att_pct >= v_batch.min_attendance_percent;
    END IF;

    SELECT
        COALESCE(ARRAY_AGG(bi.title ORDER BY bi.sort_order, bi.opens_at), ARRAY[]::TEXT[]),
        COUNT(*)::int
    INTO v_unmet_titles, v_unmet_count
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

    passed := (v_credits_ok AND v_att_ok AND v_unmet_count = 0);
    earned_credits := ROUND(v_total_credits, 2);
    effective_max := ROUND(v_eff_max, 2);
    attendance_percent := v_att_pct;
    mandatory_unmet_count := v_unmet_count;
    mandatory_unmet_titles := v_unmet_titles;
    RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public._batch_student_passed_rules(UUID, UUID) FROM PUBLIC;

-- Upgrade existing batch_is_certificate_eligible(batch_id, student_id) so certificates
-- also require the batch to be finalized (batches.finalized_at IS NOT NULL).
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
    v_rule RECORD;
BEGIN
    IF p_batch_id IS NULL OR p_student_id IS NULL THEN
        RETURN FALSE;
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL OR v_batch.finalized_at IS NULL OR v_batch.status = 'cancelled' THEN
        RETURN FALSE;
    END IF;

    SELECT * INTO v_enr
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND student_id = p_student_id;

    IF v_enr.id IS NULL OR v_enr.status NOT IN ('confirmed', 'completed') THEN
        RETURN FALSE;
    END IF;

    SELECT * INTO v_rule FROM public._batch_student_passed_rules(p_batch_id, p_student_id);
    RETURN COALESCE(v_rule.passed, FALSE);
END;
$$;

REVOKE ALL ON FUNCTION public.batch_is_certificate_eligible(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_is_certificate_eligible(UUID, UUID) TO authenticated, service_role;

-- Requested alias/public function: is_batch_certificate_eligible(batch_id, student_id)
CREATE OR REPLACE FUNCTION public.is_batch_certificate_eligible(
    batch_id UUID,
    student_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.batch_is_certificate_eligible(batch_id, student_id);
$$;

REVOKE ALL ON FUNCTION public.is_batch_certificate_eligible(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_batch_certificate_eligible(UUID, UUID) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.check_batch_certificate_eligibility(
    p_batch_id UUID,
    p_student_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_batch public.batches%ROWTYPE;
    v_enr public.batch_enrollments%ROWTYPE;
    v_rule RECORD;
    v_already_issued BOOLEAN := FALSE;
    v_eligible BOOLEAN := FALSE;
    v_reason TEXT := NULL;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RETURN jsonb_build_object('is_eligible', FALSE, 'reason', 'Batch not found');
    END IF;

    IF v_uid IS NOT NULL AND v_uid <> p_student_id AND NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden';
    END IF;

    SELECT * INTO v_enr
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND student_id = p_student_id;

    SELECT * INTO v_rule FROM public._batch_student_passed_rules(p_batch_id, p_student_id);

    SELECT EXISTS (
        SELECT 1 FROM public.certificates c
        WHERE c.batch_id = p_batch_id AND c.student_id = p_student_id AND c.status = 'issued'
    ) INTO v_already_issued;

    IF v_enr.id IS NULL OR v_enr.status NOT IN ('confirmed', 'completed') THEN
        v_eligible := FALSE;
        v_reason := 'Student is not an active member of this batch.';
    ELSIF v_batch.status = 'cancelled' THEN
        v_eligible := FALSE;
        v_reason := 'This batch was cancelled.';
    ELSIF v_batch.finalized_at IS NULL THEN
        v_eligible := FALSE;
        v_reason := 'Certificates unlock after the administrator finalizes the batch.';
    ELSIF NOT COALESCE(v_rule.passed, FALSE) THEN
        v_eligible := FALSE;
        v_reason := 'Student did not meet all batch pass requirements (credits, attendance, or mandatory items).';
    ELSE
        v_eligible := TRUE;
        v_reason := 'Eligible for batch certificate.';
    END IF;

    RETURN jsonb_build_object(
        'batch_id', p_batch_id,
        'student_id', p_student_id,
        'is_eligible', v_eligible,
        'is_finalized', (v_batch.finalized_at IS NOT NULL),
        'finalized_at', v_batch.finalized_at,
        'earned_credits', COALESCE(v_rule.earned_credits, 0),
        'effective_max', COALESCE(v_rule.effective_max, 0),
        'pass_credits', COALESCE(v_batch.pass_credits, 0),
        'attendance_percent', COALESCE(v_rule.attendance_percent, 0),
        'min_attendance_percent', v_batch.min_attendance_percent,
        'mandatory_unmet_count', COALESCE(v_rule.mandatory_unmet_count, 0),
        'mandatory_unmet_titles', COALESCE(v_rule.mandatory_unmet_titles, ARRAY[]::TEXT[]),
        'already_issued', v_already_issued,
        'reason', v_reason
    );
END;
$$;

REVOKE ALL ON FUNCTION public.check_batch_certificate_eligibility(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_batch_certificate_eligibility(UUID, UUID) TO authenticated, service_role;

-- Update get_student_batch_home compatibility check if needed (handles boolean or jsonb cleanly;
-- note 000044 called batch_is_certificate_eligible into v_elig JSONB which caught type error earlier,
-- let's provide structured object cleanly from check_batch_certificate_eligibility when queried separately).

-- Issue single batch certificate RPC (idempotent reuse of existing issued row)
CREATE OR REPLACE FUNCTION public.issue_batch_certificate(
    p_batch_id UUID,
    p_student_id UUID,
    p_issued_by UUID DEFAULT NULL,
    p_is_force_issued BOOLEAN DEFAULT FALSE,
    p_force_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_actor UUID := COALESCE(p_issued_by, auth.uid());
    v_batch public.batches%ROWTYPE;
    v_course public.courses%ROWTYPE;
    v_existing public.certificates%ROWTYPE;
    v_inserted public.certificates%ROWTYPE;
    v_rule RECORD;
    v_eligible BOOLEAN := FALSE;
    v_score INT := NULL;
    v_grade TEXT := NULL;
    v_cert_num TEXT;
    v_today DATE := timezone('utc'::text, now())::date;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;
    SELECT * INTO v_course FROM public.courses WHERE id = v_batch.course_id;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('certificates.issue') AND public.is_assigned_admin(v_batch.course_id))
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_batch.course_id))
        OR (v_uid = p_student_id AND NOT COALESCE(p_is_force_issued, FALSE))
    ) THEN
        RAISE EXCEPTION 'Forbidden: You do not have permission to issue this batch certificate.';
    END IF;

    IF COALESCE(p_is_force_issued, FALSE) AND NOT (
        public.is_super_admin() OR public.is_assigned_admin(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden: Only Admins may force-issue batch certificates.';
    END IF;

    SELECT * INTO v_existing
    FROM public.certificates c
    WHERE c.batch_id = p_batch_id AND c.student_id = p_student_id
    ORDER BY (c.status = 'issued') DESC, c.created_at DESC
    LIMIT 1;

    IF v_existing.id IS NOT NULL AND v_existing.status = 'issued' THEN
        RETURN jsonb_build_object(
            'success', TRUE,
            'already_issued', TRUE,
            'certificate', to_jsonb(v_existing)
        );
    END IF;

    v_eligible := public.is_batch_certificate_eligible(p_batch_id, p_student_id);
    IF NOT v_eligible AND NOT COALESCE(p_is_force_issued, FALSE) THEN
        RAISE EXCEPTION 'Student is not eligible: batch must be finalized and all pass rules met.';
    END IF;

    SELECT * INTO v_rule FROM public._batch_student_passed_rules(p_batch_id, p_student_id);
    IF COALESCE(v_rule.effective_max, 0) > 0 THEN
        v_score := LEAST(100, GREATEST(0, ROUND((v_rule.earned_credits / v_rule.effective_max) * 100)::int));
        v_grade := CASE
            WHEN v_score >= 90 THEN 'A+'
            WHEN v_score >= 80 THEN 'A'
            WHEN v_score >= 70 THEN 'B+'
            WHEN v_score >= 50 THEN 'B'
            ELSE 'C'
        END;
    END IF;

    v_cert_num := 'TNV-' || to_char(v_today, 'YYYY') || '-B' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 6));

    IF v_existing.id IS NOT NULL AND v_existing.status = 'revoked' THEN
        UPDATE public.certificates
        SET status = 'issued',
            certificate_number = v_cert_num,
            issue_date = v_today,
            completion_date = COALESCE(v_batch.ends_on::date, v_today),
            issued_by = v_actor,
            overall_score = v_score,
            grade = v_grade,
            is_force_issued = COALESCE(p_is_force_issued, FALSE),
            revoked_reason = NULL
        WHERE id = v_existing.id
        RETURNING * INTO v_inserted;
    ELSE
        INSERT INTO public.certificates (
            student_id, course_id, workshop_id, batch_id,
            certificate_number, issue_date, completion_date,
            status, issued_by, overall_score, grade, is_force_issued
        ) VALUES (
            p_student_id, v_batch.course_id, v_course.workshop_id, p_batch_id,
            v_cert_num, v_today, COALESCE(v_batch.ends_on::date, v_today),
            'issued', v_actor, v_score, v_grade, COALESCE(p_is_force_issued, FALSE)
        )
        RETURNING * INTO v_inserted;
    END IF;

    PERFORM public._log_batch_activity(
        v_actor,
        CASE WHEN COALESCE(p_is_force_issued, FALSE) THEN 'batch_certificate_force_issued' ELSE 'batch_certificate_issued' END,
        'certificate',
        v_inserted.id,
        jsonb_build_object(
            'batch_id', p_batch_id,
            'student_id', p_student_id,
            'certificate_number', v_inserted.certificate_number,
            'force_reason', p_force_reason
        )
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'already_issued', FALSE,
        'certificate', to_jsonb(v_inserted)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.issue_batch_certificate(UUID, UUID, UUID, BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_batch_certificate(UUID, UUID, UUID, BOOLEAN, TEXT) TO authenticated;

-- Admin Batch Certificates roster & issued list
CREATE OR REPLACE FUNCTION public.admin_get_batch_certificates_overview(
    p_batch_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_batch public.batches%ROWTYPE;
    v_course public.courses%ROWTYPE;
    v_candidates JSONB;
    v_certificates JSONB;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;
    SELECT * INTO v_course FROM public.courses WHERE id = v_batch.course_id;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden';
    END IF;

    SELECT COALESCE(jsonb_agg(row_obj ORDER BY (row_obj->>'full_name') ASC), '[]'::jsonb)
    INTO v_candidates
    FROM (
        SELECT jsonb_build_object(
            'student_id', be.student_id,
            'enrollment_status', be.status,
            'full_name', p.full_name,
            'email', p.email,
            'college_name', p.college_name,
            'department', p.department,
            'earned_credits', rule.earned_credits,
            'effective_max', rule.effective_max,
            'attendance_percent', rule.attendance_percent,
            'mandatory_unmet_count', rule.mandatory_unmet_count,
            'mandatory_unmet_titles', rule.mandatory_unmet_titles,
            'passed_rule', rule.passed,
            'eligible', (v_batch.finalized_at IS NOT NULL AND v_batch.status <> 'cancelled' AND rule.passed),
            'score_percent', CASE
                WHEN COALESCE(rule.effective_max, 0) > 0
                    THEN LEAST(100, GREATEST(0, ROUND((rule.earned_credits / rule.effective_max) * 100)::int))
                ELSE NULL
            END,
            'existing_certificate', (
                SELECT to_jsonb(c.*)
                FROM public.certificates c
                WHERE c.batch_id = p_batch_id AND c.student_id = be.student_id AND c.status = 'issued'
                ORDER BY c.issue_date DESC LIMIT 1
            )
        ) AS row_obj
        FROM public.batch_enrollments be
        JOIN public.profiles p ON p.id = be.student_id
        CROSS JOIN LATERAL public._batch_student_passed_rules(p_batch_id, be.student_id) rule
        WHERE be.batch_id = p_batch_id
          AND be.status IN ('confirmed', 'completed')
    ) sub;

    SELECT COALESCE(jsonb_agg(cert_obj ORDER BY (cert_obj->>'issue_date') DESC), '[]'::jsonb)
    INTO v_certificates
    FROM (
        SELECT jsonb_build_object(
            'id', c.id,
            'student_id', c.student_id,
            'course_id', c.course_id,
            'batch_id', c.batch_id,
            'certificate_number', c.certificate_number,
            'issue_date', c.issue_date,
            'completion_date', c.completion_date,
            'status', c.status,
            'overall_score', c.overall_score,
            'grade', c.grade,
            'is_force_issued', c.is_force_issued,
            'revoked_reason', c.revoked_reason,
            'student', jsonb_build_object(
                'id', p.id,
                'full_name', p.full_name,
                'email', p.email,
                'college_name', p.college_name,
                'department', p.department
            ),
            'credits_earned', COALESCE((
                SELECT SUM(CASE WHEN l.reason = 'excused' THEN 0 ELSE l.credits_awarded END)
                FROM public.batch_credit_ledger l
                WHERE l.batch_id = c.batch_id AND l.student_id = c.student_id
            ), 0)
        ) AS cert_obj
        FROM public.certificates c
        JOIN public.profiles p ON p.id = c.student_id
        WHERE c.batch_id = p_batch_id
    ) sub;

    RETURN jsonb_build_object(
        'batch', to_jsonb(v_batch),
        'course', jsonb_build_object(
            'id', v_course.id,
            'title', v_course.title,
            'place', v_course.place,
            'certificate_template_id', v_course.certificate_template_id,
            'instructor_name', v_course.instructor_name
        ),
        'candidates', v_candidates,
        'certificates', v_certificates
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_batch_certificates_overview(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_batch_certificates_overview(UUID) TO authenticated;

-- Update public verify_certificate_public(p_certificate_number TEXT) keeping exact param name & keys,
-- adding batch metadata & earned credits when the certificate belongs to a batch.
CREATE OR REPLACE FUNCTION public.verify_certificate_public(
    p_certificate_number TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_result JSONB;
    v_fallback_template RECORD;
BEGIN
    SELECT
        signatory_name,
        signatory_title,
        signature_image_url,
        badge_title,
        layout,
        file_path,
        field_layout
    INTO v_fallback_template
    FROM public.certificate_templates
    WHERE is_active = TRUE
    ORDER BY created_at DESC
    LIMIT 1;

    SELECT jsonb_build_object(
        'certificate_number', c.certificate_number,
        'student_name', p.full_name,
        'college_name', p.college_name,
        'department', p.department,
        'workshop_title', COALESCE(co.title, w.title),
        'course_title', co.title,
        'issue_date', c.issue_date,
        'completion_date', c.completion_date,
        'status', c.status,
        'is_valid', (c.status = 'issued'),
        'revoked_reason', CASE WHEN c.status = 'revoked' THEN c.revoked_reason ELSE NULL END,
        'overall_score', c.overall_score,
        'grade', c.grade,
        'is_force_issued', COALESCE(c.is_force_issued, FALSE),
        'place', co.place,
        'batch_id', c.batch_id,
        'batch_name', b.name,
        'batch_starts_on', b.starts_on,
        'batch_ends_on', b.ends_on,
        'batch_timezone', b.timezone,
        'pass_credits', b.pass_credits,
        'credits_earned', CASE
            WHEN c.batch_id IS NOT NULL THEN (
                SELECT COALESCE(SUM(CASE WHEN l.reason = 'excused' THEN 0 ELSE l.credits_awarded END), 0)
                FROM public.batch_credit_ledger l
                WHERE l.batch_id = c.batch_id AND l.student_id = c.student_id
            )
            ELSE NULL
        END,
        'signatory_name', COALESCE(ct.signatory_name, v_fallback_template.signatory_name),
        'signatory_title', COALESCE(ct.signatory_title, v_fallback_template.signatory_title),
        'signature_image_url', COALESCE(ct.signature_image_url, v_fallback_template.signature_image_url),
        'badge_title', COALESCE(ct.badge_title, v_fallback_template.badge_title),
        'layout', COALESCE(ct.layout, v_fallback_template.layout, 'classic'),
        'file_path', CASE
            WHEN ct.id IS NOT NULL THEN ct.file_path
            ELSE v_fallback_template.file_path
        END,
        'field_layout', CASE
            WHEN ct.id IS NOT NULL THEN ct.field_layout
            ELSE v_fallback_template.field_layout
        END
    ) INTO v_result
    FROM public.certificates c
    JOIN public.profiles p ON p.id = c.student_id
    LEFT JOIN public.workshops w ON w.id = c.workshop_id
    LEFT JOIN public.courses co ON co.id = c.course_id
    LEFT JOIN public.batches b ON b.id = c.batch_id
    LEFT JOIN public.certificate_templates ct ON ct.id = co.certificate_template_id
    WHERE c.certificate_number = p_certificate_number;

    RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_certificate_public(TEXT) TO anon, authenticated;

-- ------------------------------------------------------------------------------
-- 4. FINALIZE BATCH (PREVIEW, CONFIRM, REOPEN WITH REASON)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_preview_finalize_batch(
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
    v_enr RECORD;
    v_rows JSONB := '[]'::jsonb;
    v_borderline JSONB := '[]'::jsonb;
    v_mandatory_failures JSONB := '[]'::jsonb;
    v_pass_count INT := 0;
    v_fail_count INT := 0;
    v_rule RECORD;
    v_credit_margin NUMERIC;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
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

    -- 1. Run close-out & full recalculation so preview reflects latest totals
    PERFORM public._batch_close_past_items_for_batch(p_batch_id, v_ts);
    FOR v_enr IN
        SELECT be.student_id
        FROM public.batch_enrollments be
        WHERE be.batch_id = p_batch_id AND be.status IN ('confirmed', 'completed')
    LOOP
        PERFORM public._recalculate_batch_credits_internal(p_batch_id, v_enr.student_id, v_ts);
    END LOOP;

    -- 2. Evaluate pass/fail, borderline, and mandatory-item failures
    FOR v_enr IN
        SELECT be.student_id, be.status, p.full_name, p.email
        FROM public.batch_enrollments be
        JOIN public.profiles p ON p.id = be.student_id
        WHERE be.batch_id = p_batch_id
          AND be.status IN ('confirmed', 'completed')
        ORDER BY p.full_name ASC
    LOOP
        SELECT * INTO v_rule FROM public._batch_student_passed_rules(p_batch_id, v_enr.student_id);

        IF COALESCE(v_rule.passed, FALSE) THEN
            v_pass_count := v_pass_count + 1;
        ELSE
            v_fail_count := v_fail_count + 1;
        END IF;

        v_credit_margin := GREATEST(COALESCE(v_batch.pass_credits, 0) - COALESCE(v_rule.earned_credits, 0), 0);

        IF NOT COALESCE(v_rule.passed, FALSE) AND (
            v_credit_margin <= GREATEST(5, COALESCE(v_batch.pass_credits, 0) * 0.15)
            OR (
                v_rule.earned_credits >= COALESCE(v_batch.pass_credits, 0)
                AND (
                    v_rule.mandatory_unmet_count > 0
                    OR (v_batch.min_attendance_percent IS NOT NULL AND v_rule.attendance_percent < v_batch.min_attendance_percent)
                )
            )
        ) THEN
            v_borderline := v_borderline || jsonb_build_object(
                'student_id', v_enr.student_id,
                'full_name', v_enr.full_name,
                'email', v_enr.email,
                'earned_credits', v_rule.earned_credits,
                'effective_max', v_rule.effective_max,
                'pass_credits', v_batch.pass_credits,
                'shortfall_credits', ROUND(v_credit_margin, 2),
                'attendance_percent', v_rule.attendance_percent,
                'mandatory_unmet_titles', v_rule.mandatory_unmet_titles
            );
        END IF;

        IF COALESCE(v_rule.mandatory_unmet_count, 0) > 0 THEN
            v_mandatory_failures := v_mandatory_failures || jsonb_build_object(
                'student_id', v_enr.student_id,
                'full_name', v_enr.full_name,
                'email', v_enr.email,
                'earned_credits', v_rule.earned_credits,
                'unmet_items', v_rule.mandatory_unmet_titles
            );
        END IF;

        v_rows := v_rows || jsonb_build_object(
            'student_id', v_enr.student_id,
            'full_name', v_enr.full_name,
            'email', v_enr.email,
            'earned_credits', v_rule.earned_credits,
            'effective_max', v_rule.effective_max,
            'attendance_percent', v_rule.attendance_percent,
            'mandatory_unmet_count', v_rule.mandatory_unmet_count,
            'mandatory_unmet_titles', v_rule.mandatory_unmet_titles,
            'passed', COALESCE(v_rule.passed, FALSE)
        );
    END LOOP;

    RETURN jsonb_build_object(
        'batch', to_jsonb(v_batch),
        'server_time', v_ts,
        'has_ended', (v_ts >= v_batch.ends_on),
        'is_finalized', (v_batch.finalized_at IS NOT NULL),
        'can_finalize', (v_ts >= v_batch.ends_on AND v_batch.finalized_at IS NULL AND v_batch.status NOT IN ('cancelled', 'archived')),
        'pass_count', v_pass_count,
        'fail_count', v_fail_count,
        'total_students', v_pass_count + v_fail_count,
        'borderline_students', v_borderline,
        'mandatory_failures', v_mandatory_failures,
        'students', v_rows
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_preview_finalize_batch(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_preview_finalize_batch(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_confirm_finalize_batch(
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
    v_enr RECORD;
    v_rule RECORD;
    v_pass_count INT := 0;
    v_fail_count INT := 0;
    v_notified INT := 0;
    v_result_label TEXT;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id FOR UPDATE;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_batch.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    IF v_batch.status IN ('cancelled', 'archived') THEN
        RAISE EXCEPTION 'Cannot finalize a cancelled or archived batch.';
    END IF;

    IF v_ts < v_batch.ends_on THEN
        RAISE EXCEPTION 'Batch has not ended yet (ends_on: %). Finalize is allowed only after ends_on.', v_batch.ends_on;
    END IF;

    IF v_batch.finalized_at IS NOT NULL THEN
        RAISE EXCEPTION 'Batch is already finalized.';
    END IF;

    -- Final close-out + recalculation
    PERFORM public._batch_close_past_items_for_batch(p_batch_id, v_ts);
    FOR v_enr IN
        SELECT be.student_id
        FROM public.batch_enrollments be
        WHERE be.batch_id = p_batch_id AND be.status IN ('confirmed', 'completed')
    LOOP
        PERFORM public._recalculate_batch_credits_internal(p_batch_id, v_enr.student_id, v_ts);
    END LOOP;

    -- Lock batch results and mark confirmed enrollments as completed
    UPDATE public.batches
    SET finalized_at = v_ts,
        results_published_at = COALESCE(results_published_at, v_ts),
        status = 'completed',
        updated_at = v_ts
    WHERE id = p_batch_id
    RETURNING * INTO v_batch;

    UPDATE public.batch_enrollments
    SET status = 'completed',
        updated_at = v_ts
    WHERE batch_id = p_batch_id AND status = 'confirmed';

    -- Notify every active student with their final result and credits
    FOR v_enr IN
        SELECT be.student_id, p.full_name, p.email
        FROM public.batch_enrollments be
        JOIN public.profiles p ON p.id = be.student_id
        WHERE be.batch_id = p_batch_id AND be.status = 'completed'
    LOOP
        SELECT * INTO v_rule FROM public._batch_student_passed_rules(p_batch_id, v_enr.student_id);
        IF COALESCE(v_rule.passed, FALSE) THEN
            v_pass_count := v_pass_count + 1;
            v_result_label := 'Passed';
        ELSE
            v_fail_count := v_fail_count + 1;
            v_result_label := 'Did not pass';
        END IF;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_enr.student_id,
            'Batch Results Published: ' || v_batch.name,
            'Final result: ' || v_result_label || '. Credits earned: ' ||
            ROUND(COALESCE(v_rule.earned_credits, 0), 2)::text || ' / ' ||
            ROUND(COALESCE(v_rule.effective_max, 0), 2)::text ||
            ' (Pass mark: ' || ROUND(COALESCE(v_batch.pass_credits, 0), 2)::text || ').' ||
            CASE WHEN COALESCE(v_rule.passed, FALSE) THEN ' You are eligible for your Batch Certificate.' ELSE '' END,
            CASE WHEN COALESCE(v_rule.passed, FALSE) THEN 'success'::public.notification_type ELSE 'info'::public.notification_type END,
            CASE WHEN COALESCE(v_rule.passed, FALSE) THEN '/student/batch-certificates' ELSE '/student/batch-credits' END
        );

        IF v_enr.email IS NOT NULL AND TRIM(v_enr.email) <> '' THEN
            INSERT INTO public.batch_email_outbox (
                to_email, subject, body, send_after, dedupe_key, batch_id, student_id
            ) VALUES (
                v_enr.email,
                'Final Results: ' || v_batch.name || ' — ' || v_result_label,
                'Hello ' || COALESCE(v_enr.full_name, 'Student') || E',\n\nFinal results for "' || v_batch.name ||
                E'" have been published.\n\nResult: ' || v_result_label ||
                E'\nCredits earned: ' || ROUND(COALESCE(v_rule.earned_credits, 0), 2)::text ||
                ' / ' || ROUND(COALESCE(v_rule.effective_max, 0), 2)::text ||
                ' (Pass mark: ' || ROUND(COALESCE(v_batch.pass_credits, 0), 2)::text || ')' ||
                CASE WHEN COALESCE(v_rule.passed, FALSE)
                     THEN E'\n\nYou have met all completion requirements and can view your certificate in Batch Certificates.'
                     ELSE ''
                END,
                v_ts,
                'batch_finalized:' || p_batch_id::text || ':' || v_enr.student_id::text || ':' || EXTRACT(EPOCH FROM v_ts)::bigint::text,
                p_batch_id,
                v_enr.student_id
            )
            ON CONFLICT (dedupe_key) DO NOTHING;
        END IF;

        v_notified := v_notified + 1;
    END LOOP;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_finalized',
        'batch',
        p_batch_id,
        jsonb_build_object(
            'finalized_at', v_ts,
            'pass_count', v_pass_count,
            'fail_count', v_fail_count,
            'notified_students', v_notified
        )
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'batch', to_jsonb(v_batch),
        'pass_count', v_pass_count,
        'fail_count', v_fail_count,
        'notified_students', v_notified
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_confirm_finalize_batch(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_confirm_finalize_batch(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_reopen_batch_results(
    p_batch_id UUID,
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
    v_clean_reason TEXT := TRIM(COALESCE(p_reason, ''));
    v_batch public.batches%ROWTYPE;
BEGIN
    IF LENGTH(v_clean_reason) = 0 THEN
        RAISE EXCEPTION 'A reason is required to reopen batch results.';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id FOR UPDATE;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_batch.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    IF v_batch.finalized_at IS NULL THEN
        RAISE EXCEPTION 'Batch results are not finalized.';
    END IF;

    UPDATE public.batches
    SET finalized_at = NULL,
        results_published_at = NULL,
        status = CASE WHEN v_ts < v_batch.starts_on THEN 'open' ELSE 'running' END,
        reopen_reason = v_clean_reason,
        reopened_at = v_ts,
        reopened_by = v_uid,
        updated_at = v_ts
    WHERE id = p_batch_id
    RETURNING * INTO v_batch;

    UPDATE public.batch_enrollments
    SET status = 'confirmed',
        updated_at = v_ts
    WHERE batch_id = p_batch_id AND status = 'completed';

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_results_reopened',
        'batch',
        p_batch_id,
        jsonb_build_object(
            'reason', v_clean_reason,
            'reopened_at', v_ts
        )
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'batch', to_jsonb(v_batch)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_reopen_batch_results(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_reopen_batch_results(UUID, TEXT, TIMESTAMPTZ) TO authenticated;

-- ------------------------------------------------------------------------------
-- 5. PER-BATCH LEADERBOARD BY CREDITS (MEMBERS ONLY + HIDE NAMES OPTION)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_set_batch_leaderboard_visibility(
    p_batch_id UUID,
    p_hide_names BOOLEAN
)
RETURNS public.batches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_row public.batches%ROWTYPE;
BEGIN
    SELECT * INTO v_row FROM public.batches WHERE id = p_batch_id FOR UPDATE;
    IF v_row.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_row.course_id))
        OR (public.has_permission('batches.credits') AND public.is_assigned_admin(v_row.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    UPDATE public.batches
    SET leaderboard_hide_names = COALESCE(p_hide_names, FALSE),
        updated_at = timezone('utc'::text, now())
    WHERE id = p_batch_id
    RETURNING * INTO v_row;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_leaderboard_visibility_updated',
        'batch',
        p_batch_id,
        jsonb_build_object('leaderboard_hide_names', v_row.leaderboard_hide_names)
    );

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_batch_leaderboard_visibility(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_batch_leaderboard_visibility(UUID, BOOLEAN) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_leaderboard(
    p_batch_id UUID
)
RETURNS TABLE (
    rank BIGINT,
    display_name TEXT,
    initials TEXT,
    earned_credits NUMERIC(10, 2),
    effective_max NUMERIC(10, 2),
    pass_credits NUMERIC(10, 2),
    attendance_percent NUMERIC(5, 1),
    is_current_user BOOLEAN,
    caller_is_enrolled BOOLEAN,
    hide_names BOOLEAN,
    rank_change INT,
    is_new_rank BOOLEAN
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_batch public.batches%ROWTYPE;
    v_caller_member BOOLEAN := FALSE;
    v_caller_staff BOOLEAN := FALSE;
    v_week_start DATE := date_trunc('week', timezone('utc'::text, now()))::date;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: Authentication required.';
    END IF;

    IF p_batch_id IS NULL THEN
        RETURN;
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RETURN;
    END IF;

    v_caller_member := public.is_batch_member(p_batch_id, v_uid);
    v_caller_staff := (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
    );

    IF NOT v_caller_member AND NOT v_caller_staff THEN
        RAISE EXCEPTION 'Forbidden: Leaderboard is only visible to batch members.';
    END IF;

    -- Save weekly rank snapshot (first evaluation per week) without overwriting earlier weeks
    INSERT INTO public.leaderboard_snapshots (scope, course_id, batch_id, student_id, rank, week_start)
    SELECT
        'batch',
        NULL,
        p_batch_id,
        r.student_id,
        r.calc_rank,
        v_week_start
    FROM (
        SELECT
            be.student_id,
            RANK() OVER (
                ORDER BY
                    COALESCE(rule.earned_credits, 0) DESC,
                    COALESCE(rule.attendance_percent, 0) DESC,
                    be.joined_at ASC
            ) AS calc_rank
        FROM public.batch_enrollments be
        CROSS JOIN LATERAL public._batch_student_passed_rules(p_batch_id, be.student_id) rule
        WHERE be.batch_id = p_batch_id AND be.status IN ('confirmed', 'completed')
    ) r
    ON CONFLICT DO NOTHING;

    RETURN QUERY
    WITH ranked AS (
        SELECT
            be.student_id,
            RANK() OVER (
                ORDER BY
                    COALESCE(rule.earned_credits, 0) DESC,
                    COALESCE(rule.attendance_percent, 0) DESC,
                    be.joined_at ASC
            ) AS calc_rank,
            COALESCE(rule.earned_credits, 0)::NUMERIC(10, 2) AS earned_credits,
            COALESCE(rule.effective_max, 0)::NUMERIC(10, 2) AS effective_max,
            COALESCE(rule.attendance_percent, 100)::NUMERIC(5, 1) AS attendance_percent,
            COALESCE(p.show_on_leaderboard, TRUE) AS show_flag,
            p.full_name
        FROM public.batch_enrollments be
        JOIN public.profiles p ON p.id = be.student_id
        CROSS JOIN LATERAL public._batch_student_passed_rules(p_batch_id, be.student_id) rule
        WHERE be.batch_id = p_batch_id
          AND be.status IN ('confirmed', 'completed')
    ),
    prev_ranks AS (
        SELECT DISTINCT ON (ls.student_id)
            ls.student_id,
            ls.rank AS prev_rank
        FROM public.leaderboard_snapshots ls
        WHERE ls.scope = 'batch'
          AND ls.batch_id = p_batch_id
          AND ls.week_start < v_week_start
        ORDER BY ls.student_id, ls.week_start DESC
    )
    SELECT
        r.calc_rank AS rank,
        CASE
            WHEN COALESCE(v_batch.leaderboard_hide_names, FALSE) THEN dn.initials
            ELSE dn.display_name
        END AS display_name,
        dn.initials,
        r.earned_credits,
        r.effective_max,
        COALESCE(v_batch.pass_credits, 0)::NUMERIC(10, 2) AS pass_credits,
        r.attendance_percent,
        (r.student_id = v_uid) AS is_current_user,
        v_caller_member AS caller_is_enrolled,
        COALESCE(v_batch.leaderboard_hide_names, FALSE) AS hide_names,
        CASE
            WHEN pr.prev_rank IS NOT NULL THEN (pr.prev_rank - r.calc_rank)::INT
            ELSE NULL
        END AS rank_change,
        (pr.prev_rank IS NULL) AS is_new_rank
    FROM ranked r
    LEFT JOIN prev_ranks pr ON pr.student_id = r.student_id
    CROSS JOIN LATERAL public._leaderboard_display_name(r.full_name, r.show_flag) dn
    ORDER BY r.calc_rank ASC, display_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_leaderboard(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_leaderboard(UUID) TO authenticated;

-- ------------------------------------------------------------------------------
-- 6. REPORTS & EXPORT DATASET RPC
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_get_batch_report_data(
    p_batch_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_batch public.batches%ROWTYPE;
    v_course public.courses%ROWTYPE;
    v_seat_summary JSONB;
    v_live_classes JSONB;
    v_attendance_rows JSONB;
    v_credit_rows JSONB;
    v_payment_rows JSONB;
    v_waitlist_rows JSONB;
    v_schedule_rows JSONB;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;
    SELECT * INTO v_course FROM public.courses WHERE id = v_batch.course_id;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden';
    END IF;

    v_seat_summary := public.get_batch_seat_summary(p_batch_id, p_now);

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'batch_item_id', bi.id,
        'live_session_id', ls.id,
        'title', bi.title,
        'opens_at', bi.opens_at,
        'closes_at', bi.closes_at,
        'session_date', ls.session_date,
        'start_time', ls.start_time,
        'end_time', ls.end_time
    ) ORDER BY bi.opens_at ASC), '[]'::jsonb)
    INTO v_live_classes
    FROM public.batch_items bi
    JOIN public.live_sessions ls ON ls.id = bi.ref_id
    WHERE bi.batch_id = p_batch_id AND bi.kind = 'live_class';

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'live_session_id', bi.ref_id,
        'class_title', bi.title,
        'opens_at', bi.opens_at,
        'student_id', be.student_id,
        'student_name', p.full_name,
        'email', p.email,
        'phone', p.phone,
        'college_name', p.college_name,
        'status', COALESCE(a.status::text, CASE WHEN l.reason = 'excused' THEN 'excused' ELSE 'not_marked' END),
        'joined_at', a.joined_at,
        'late_minutes', a.late_minutes,
        'remarks', a.remarks
    ) ORDER BY bi.opens_at ASC, p.full_name ASC), '[]'::jsonb)
    INTO v_attendance_rows
    FROM public.batch_items bi
    CROSS JOIN public.batch_enrollments be
    JOIN public.profiles p ON p.id = be.student_id
    LEFT JOIN public.attendance a ON a.live_session_id = bi.ref_id AND a.student_id = be.student_id
    LEFT JOIN public.batch_credit_ledger l ON l.batch_item_id = bi.id AND l.student_id = be.student_id
    WHERE bi.batch_id = p_batch_id
      AND bi.kind = 'live_class'
      AND be.batch_id = p_batch_id
      AND be.status IN ('confirmed', 'completed');

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'student_id', be.student_id,
        'student_name', p.full_name,
        'email', p.email,
        'college_name', p.college_name,
        'enrollment_status', be.status,
        'earned_credits', rule.earned_credits,
        'effective_max', rule.effective_max,
        'pass_credits', v_batch.pass_credits,
        'attendance_percent', rule.attendance_percent,
        'mandatory_unmet_count', rule.mandatory_unmet_count,
        'passed', rule.passed
    ) ORDER BY rule.earned_credits DESC, p.full_name ASC), '[]'::jsonb)
    INTO v_credit_rows
    FROM public.batch_enrollments be
    JOIN public.profiles p ON p.id = be.student_id
    CROSS JOIN LATERAL public._batch_student_passed_rules(p_batch_id, be.student_id) rule
    WHERE be.batch_id = p_batch_id
      AND be.status IN ('confirmed', 'completed');

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'payment_id', py.id,
        'student_id', py.student_id,
        'student_name', p.full_name,
        'email', p.email,
        'phone', p.phone,
        'enrollment_status', COALESCE(be.status, 'none'),
        'payment_status', py.status::text,
        'refund_status', py.refund_status,
        'reference_code', py.reference_code,
        'utr', COALESCE(py.utr, py.transaction_reference),
        'expected_amount_inr', ROUND(COALESCE(py.expected_amount, ROUND(py.amount * 100)::bigint) / 100.0, 2),
        'received_amount_inr', CASE WHEN py.received_amount IS NOT NULL THEN ROUND(py.received_amount / 100.0, 2) ELSE NULL END,
        'refund_reference', py.refund_reference,
        'refunded_at', py.refunded_at,
        'created_at', py.created_at
    ) ORDER BY py.created_at DESC), '[]'::jsonb)
    INTO v_payment_rows
    FROM public.payments py
    JOIN public.profiles p ON p.id = py.student_id
    LEFT JOIN public.batch_enrollments be ON be.batch_id = p_batch_id AND be.student_id = py.student_id
    WHERE py.batch_id = p_batch_id;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'position', ROW_NUMBER() OVER (ORDER BY be.created_at ASC, be.id ASC),
        'student_id', be.student_id,
        'student_name', p.full_name,
        'email', p.email,
        'phone', p.phone,
        'college_name', p.college_name,
        'department', p.department,
        'joined_waitlist_at', be.created_at,
        'status', be.status
    ) ORDER BY be.created_at ASC, be.id ASC), '[]'::jsonb)
    INTO v_waitlist_rows
    FROM public.batch_enrollments be
    JOIN public.profiles p ON p.id = be.student_id
    WHERE be.batch_id = p_batch_id AND be.status = 'waitlisted';

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'sort_order', bi.sort_order,
        'kind', bi.kind,
        'title', bi.title,
        'opens_at', bi.opens_at,
        'closes_at', bi.closes_at,
        'credits_max', bi.credits_max,
        'is_mandatory', bi.is_mandatory,
        'meeting_link', COALESCE(ls.meeting_link, v_batch.meeting_link)
    ) ORDER BY bi.sort_order ASC, bi.opens_at ASC), '[]'::jsonb)
    INTO v_schedule_rows
    FROM public.batch_items bi
    LEFT JOIN public.live_sessions ls ON bi.kind = 'live_class' AND ls.id = bi.ref_id
    WHERE bi.batch_id = p_batch_id;

    RETURN jsonb_build_object(
        'batch', to_jsonb(v_batch),
        'course', jsonb_build_object('id', v_course.id, 'title', v_course.title, 'instructor_name', v_course.instructor_name),
        'seat_summary', v_seat_summary,
        'live_classes', v_live_classes,
        'attendance_rows', v_attendance_rows,
        'credit_rows', v_credit_rows,
        'payment_rows', v_payment_rows,
        'waitlist_rows', v_waitlist_rows,
        'schedule_rows', v_schedule_rows
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_batch_report_data(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_batch_report_data(UUID, TIMESTAMPTZ) TO authenticated;

-- ------------------------------------------------------------------------------
-- 7. BATCH CANCELLATION, REMOVAL & MANUAL UPI REFUND QUEUE
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._flag_batch_student_payments_refund_due(
    p_batch_id UUID,
    p_student_id UUID,
    p_actor UUID,
    p_reason TEXT,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_pay RECORD;
    v_flagged INT := 0;
BEGIN
    FOR v_pay IN
        SELECT *
        FROM public.payments
        WHERE batch_id = p_batch_id
          AND student_id = p_student_id
          AND status IN ('approved', 'verified', 'pending_review', 'pending')
          AND COALESCE(refund_status, '') <> 'refunded'
        FOR UPDATE
    LOOP
        UPDATE public.payments
        SET refund_followup_needed = TRUE,
            refund_status = 'refund_due',
            updated_at = v_ts
        WHERE id = v_pay.id;

        IF COALESCE(v_pay.refund_status, '') <> 'refund_due' THEN
            INSERT INTO public.payment_audit (
                payment_id, actor, action, old_status, new_status, amount, notes
            ) VALUES (
                v_pay.id,
                p_actor,
                'refund_due',
                v_pay.status::text,
                'refund_due',
                COALESCE(v_pay.received_amount, v_pay.expected_amount, ROUND(v_pay.amount * 100)::bigint),
                LEFT(COALESCE(NULLIF(TRIM(p_reason), ''), 'Batch payment refund due'), 500)
            );
        END IF;

        v_flagged := v_flagged + 1;
    END LOOP;

    RETURN v_flagged;
END;
$$;

REVOKE ALL ON FUNCTION public._flag_batch_student_payments_refund_due(UUID, UUID, UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;

-- Upgrade admin_cancel_batch so paid payments record 'refund_due' in payment_audit + refund_status
CREATE OR REPLACE FUNCTION public.admin_cancel_batch(
    p_batch_id UUID,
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
    v_clean_reason TEXT := COALESCE(NULLIF(TRIM(p_reason), ''), 'Cancelled by administrator');
    v_row public.batches%ROWTYPE;
    v_enr RECORD;
    v_notified INT := 0;
    v_refund_flagged INT := 0;
    v_pay_flagged INT := 0;
    v_needs_refund BOOLEAN;
BEGIN
    SELECT * INTO v_row FROM public.batches WHERE id = p_batch_id FOR UPDATE;
    IF v_row.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_row.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    UPDATE public.batches
    SET status = 'cancelled',
        cancel_reason = v_clean_reason,
        updated_at = v_ts
    WHERE id = p_batch_id
    RETURNING * INTO v_row;

    FOR v_enr IN
        SELECT be.id AS enrollment_id, be.student_id, be.status, be.payment_id, p.email, p.full_name,
               pay.status AS pay_status
        FROM public.batch_enrollments be
        JOIN public.profiles p ON p.id = be.student_id
        LEFT JOIN public.payments pay ON pay.id = be.payment_id
        WHERE be.batch_id = p_batch_id
          AND be.status IN ('confirmed', 'reserved', 'waitlisted')
    LOOP
        v_pay_flagged := 0;
        IF v_row.is_paid THEN
            v_pay_flagged := public._flag_batch_student_payments_refund_due(
                p_batch_id,
                v_enr.student_id,
                v_uid,
                'Batch cancelled: ' || v_clean_reason,
                v_ts
            );
        END IF;

        v_needs_refund := v_pay_flagged > 0;

        IF v_needs_refund THEN
            v_refund_flagged := v_refund_flagged + 1;
            UPDATE public.batch_enrollments
            SET status = 'cancelled',
                cancelled_at = v_ts,
                cancel_reason = v_clean_reason,
                refund_followup_needed = TRUE,
                updated_at = v_ts
            WHERE id = v_enr.enrollment_id;
        ELSE
            UPDATE public.batch_enrollments
            SET status = 'cancelled',
                cancelled_at = v_ts,
                cancel_reason = v_clean_reason,
                updated_at = v_ts
            WHERE id = v_enr.enrollment_id;
        END IF;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_enr.student_id,
            'Batch Cancelled: ' || v_row.name,
            'The cohort batch "' || v_row.name || '" has been cancelled. Reason: ' || v_clean_reason ||
            CASE WHEN v_needs_refund THEN ' Your UPI payment has been queued for manual refund (refund_due).' ELSE '' END,
            'warning'::public.notification_type,
            '/student/my-batches'
        );

        IF v_enr.email IS NOT NULL AND TRIM(v_enr.email) <> '' THEN
            INSERT INTO public.batch_email_outbox (
                to_email, subject, body, send_after, dedupe_key, batch_id, student_id
            ) VALUES (
                v_enr.email,
                'Batch Cancelled: ' || v_row.name,
                'Hello ' || COALESCE(v_enr.full_name, 'Student') || E',\n\nThe batch "' || v_row.name ||
                '" has been cancelled.\nReason: ' || v_clean_reason ||
                CASE WHEN v_needs_refund THEN E'\n\nYour fee payment has been marked as refund_due and added to our manual UPI refund queue.' ELSE '' END,
                v_ts,
                'batch_cancelled:' || p_batch_id::text || ':' || v_enr.student_id::text,
                p_batch_id,
                v_enr.student_id
            )
            ON CONFLICT (dedupe_key) DO NOTHING;
        END IF;

        v_notified := v_notified + 1;
    END LOOP;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_cancelled',
        'batch',
        v_row.id,
        jsonb_build_object(
            'reason', v_clean_reason,
            'notified_students', v_notified,
            'refund_followup_count', v_refund_flagged
        )
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'batch_id', v_row.id,
        'notified_students', v_notified,
        'refund_followup_count', v_refund_flagged
    );
END;
$$;

-- Upgrade admin_decide_batch_application so removing a paid student marks payment 'refund_due' in payment_audit & notifies student
CREATE OR REPLACE FUNCTION public.admin_decide_batch_application(
    p_enrollment_id UUID,
    p_decision TEXT,
    p_reason TEXT DEFAULT NULL,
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
    v_enr public.batch_enrollments%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_student public.profiles%ROWTYPE;
    v_promoted INT := 0;
    v_pay_flagged INT := 0;
    v_clean_reason TEXT := NULLIF(TRIM(COALESCE(p_reason, '')), '');
BEGIN
    SELECT * INTO v_enr FROM public.batch_enrollments WHERE id = p_enrollment_id FOR UPDATE;
    IF v_enr.id IS NULL THEN
        RAISE EXCEPTION 'Batch enrollment not found';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_enr.batch_id FOR UPDATE;
    SELECT * INTO v_student FROM public.profiles WHERE id = v_enr.student_id;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_batch.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    IF p_decision = 'approve' THEN
        IF v_batch.is_paid AND NOT EXISTS (
            SELECT 1 FROM public.payments py
            WHERE py.batch_id = v_batch.id AND py.student_id = v_enr.student_id
              AND py.status IN ('approved', 'verified')
        ) THEN
            RAISE EXCEPTION 'PAID_PAYMENT_UNVERIFIED: Use Paid Course Enrollments to verify the student payment before confirming.';
        END IF;

        UPDATE public.batch_enrollments
        SET status = 'confirmed',
            reserved_until = NULL,
            joined_at = COALESCE(joined_at, v_ts),
            updated_at = v_ts
        WHERE id = p_enrollment_id;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_enr.student_id,
            'Batch Seat Confirmed: ' || v_batch.name,
            'Your seat in batch "' || v_batch.name || '" has been confirmed by the administrator.',
            'success'::public.notification_type,
            '/student/batches/' || v_batch.id::text
        );

        PERFORM public._log_batch_activity(
            v_uid,
            'batch_application_approved',
            'batch_enrollment',
            v_enr.id,
            jsonb_build_object('batch_id', v_batch.id, 'student_id', v_enr.student_id)
        );
    ELSIF p_decision IN ('reject', 'remove') THEN
        IF v_batch.is_paid THEN
            v_pay_flagged := public._flag_batch_student_payments_refund_due(
                v_batch.id,
                v_enr.student_id,
                v_uid,
                COALESCE('Removed from batch: ' || v_clean_reason, 'Removed from paid batch by administrator'),
                v_ts
            );
        END IF;

        UPDATE public.batch_enrollments
        SET status = 'removed',
            cancelled_at = v_ts,
            cancel_reason = v_clean_reason,
            reserved_until = NULL,
            refund_followup_needed = (v_pay_flagged > 0),
            updated_at = v_ts
        WHERE id = p_enrollment_id;

        v_promoted := public._batch_promote_waitlist_internal(v_batch.id, v_ts);

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_enr.student_id,
            'Batch Enrollment Updated: ' || v_batch.name,
            'Your enrollment in "' || v_batch.name || '" was removed.' ||
            CASE WHEN v_clean_reason IS NOT NULL THEN ' Reason: ' || v_clean_reason ELSE '' END ||
            CASE WHEN v_pay_flagged > 0 THEN ' Your UPI payment has been queued for manual refund (refund_due).' ELSE '' END,
            'warning'::public.notification_type,
            '/student/my-batches'
        );

        IF v_pay_flagged > 0 AND v_student.email IS NOT NULL AND TRIM(v_student.email) <> '' THEN
            INSERT INTO public.batch_email_outbox (
                to_email, subject, body, send_after, dedupe_key, batch_id, student_id
            ) VALUES (
                v_student.email,
                'Refund Queued: ' || v_batch.name,
                'Hello ' || COALESCE(v_student.full_name, 'Student') || E',\n\nYour enrollment in "' || v_batch.name ||
                '" has been removed.' ||
                CASE WHEN v_clean_reason IS NOT NULL THEN E'\nReason: ' || v_clean_reason ELSE '' END ||
                E'\n\nYour fee payment has been marked as refund_due and added to our manual UPI refund queue.',
                v_ts,
                'batch_removed_refund:' || p_enrollment_id::text || ':' || EXTRACT(EPOCH FROM v_ts)::bigint::text,
                v_batch.id,
                v_enr.student_id
            )
            ON CONFLICT (dedupe_key) DO NOTHING;
        END IF;

        PERFORM public._log_batch_activity(
            v_uid,
            CASE WHEN p_decision = 'reject' THEN 'batch_application_rejected' ELSE 'batch_student_removed' END,
            'batch_enrollment',
            v_enr.id,
            jsonb_build_object(
                'batch_id', v_batch.id,
                'student_id', v_enr.student_id,
                'reason', p_reason,
                'waitlist_promoted', v_promoted,
                'refund_due_flagged', (v_pay_flagged > 0)
            )
        );
    ELSE
        RAISE EXCEPTION 'Invalid decision "%"', p_decision;
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'enrollment_id', p_enrollment_id,
        'decision', p_decision,
        'promoted_count', v_promoted,
        'refund_due_flagged', (v_pay_flagged > 0)
    );
END;
$$;

-- Refund queue list & manual "mark refunded" RPCs
CREATE OR REPLACE FUNCTION public.admin_get_batch_refund_queue()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_rows JSONB;
BEGIN
    IF NOT (
        public.is_super_admin()
        OR public.has_permission('enrollments.view')
        OR public.has_permission('enrollments.approve')
        OR public.has_permission('batches.manage')
    ) THEN
        RAISE EXCEPTION 'Forbidden';
    END IF;

    SELECT COALESCE(jsonb_agg(row_obj ORDER BY (row_obj->>'sort_priority') ASC, (row_obj->>'created_at') DESC), '[]'::jsonb)
    INTO v_rows
    FROM (
        SELECT jsonb_build_object(
            'payment_id', py.id,
            'batch_id', py.batch_id,
            'batch_name', b.name,
            'batch_status', b.status,
            'course_id', COALESCE(py.course_id, b.course_id),
            'course_title', co.title,
            'student_id', py.student_id,
            'student_name', p.full_name,
            'student_email', p.email,
            'student_phone', p.phone,
            'reference_code', py.reference_code,
            'utr', COALESCE(py.utr, py.transaction_reference),
            'amount_inr', ROUND(COALESCE(py.received_amount, py.expected_amount, ROUND(py.amount * 100)::bigint) / 100.0, 2),
            'payment_status', py.status::text,
            'refund_status', COALESCE(py.refund_status, CASE WHEN py.refund_followup_needed THEN 'refund_due' ELSE NULL END),
            'refund_reference', py.refund_reference,
            'refund_notes', py.refund_notes,
            'refunded_at', py.refunded_at,
            'refunded_by_name', ref_prof.full_name,
            'trigger_reason', COALESCE(b.cancel_reason, be.cancel_reason, (
                SELECT pa.notes FROM public.payment_audit pa
                WHERE pa.payment_id = py.id AND pa.new_status = 'refund_due'
                ORDER BY pa.created_at DESC LIMIT 1
            )),
            'created_at', py.created_at,
            'sort_priority', CASE WHEN COALESCE(py.refund_status, CASE WHEN py.refund_followup_needed THEN 'refund_due' ELSE '' END) = 'refund_due' THEN 0 ELSE 1 END
        ) AS row_obj
        FROM public.payments py
        JOIN public.batches b ON b.id = py.batch_id
        JOIN public.courses co ON co.id = COALESCE(py.course_id, b.course_id)
        JOIN public.profiles p ON p.id = py.student_id
        LEFT JOIN public.batch_enrollments be ON be.batch_id = py.batch_id AND be.student_id = py.student_id
        LEFT JOIN public.profiles ref_prof ON ref_prof.id = py.refunded_by
        WHERE py.batch_id IS NOT NULL
          AND (
              py.refund_status IN ('refund_due', 'refunded')
              OR COALESCE(py.refund_followup_needed, FALSE) = TRUE
          )
          AND (
              public.is_super_admin()
              OR public.is_assigned_admin(co.id)
          )
    ) sub;

    RETURN v_rows;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_batch_refund_queue() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_batch_refund_queue() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_mark_payment_refunded(
    p_payment_id UUID,
    p_refund_reference TEXT DEFAULT NULL,
    p_notes TEXT DEFAULT NULL,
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
    v_pay public.payments%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_student public.profiles%ROWTYPE;
    v_ref TEXT := NULLIF(TRIM(COALESCE(p_refund_reference, '')), '');
    v_notes TEXT := NULLIF(TRIM(COALESCE(p_notes, '')), '');
    v_amount_inr NUMERIC;
BEGIN
    SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
    IF v_pay.id IS NULL OR v_pay.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch payment not found';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_pay.batch_id;
    SELECT * INTO v_student FROM public.profiles WHERE id = v_pay.student_id;

    IF NOT (
        public.is_super_admin()
        OR (
            (public.has_permission('enrollments.approve') OR public.has_permission('batches.manage'))
            AND public.is_assigned_admin(COALESCE(v_pay.course_id, v_batch.course_id))
        )
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    IF COALESCE(v_pay.refund_status, '') = 'refunded' THEN
        RETURN jsonb_build_object('success', TRUE, 'already_refunded', TRUE, 'payment_id', v_pay.id);
    END IF;

    IF COALESCE(v_pay.refund_status, '') <> 'refund_due' AND NOT COALESCE(v_pay.refund_followup_needed, FALSE) THEN
        RAISE EXCEPTION 'Payment is not marked as refund_due.';
    END IF;

    UPDATE public.payments
    SET refund_status = 'refunded',
        refund_followup_needed = FALSE,
        refunded_at = v_ts,
        refunded_by = v_uid,
        refund_reference = COALESCE(v_ref, refund_reference),
        refund_notes = COALESCE(v_notes, refund_notes),
        updated_at = v_ts
    WHERE id = p_payment_id
    RETURNING * INTO v_pay;

    UPDATE public.batch_enrollments
    SET refund_followup_needed = FALSE,
        updated_at = v_ts
    WHERE batch_id = v_pay.batch_id AND student_id = v_pay.student_id;

    v_amount_inr := ROUND(COALESCE(v_pay.received_amount, v_pay.expected_amount, ROUND(v_pay.amount * 100)::bigint) / 100.0, 2);

    INSERT INTO public.payment_audit (
        payment_id, actor, action, old_status, new_status, amount, notes
    ) VALUES (
        v_pay.id,
        v_uid,
        'refunded',
        'refund_due',
        'refunded',
        COALESCE(v_pay.received_amount, v_pay.expected_amount, ROUND(v_pay.amount * 100)::bigint),
        LEFT('Manual UPI refund marked completed' ||
            CASE WHEN v_ref IS NOT NULL THEN ' (Ref: ' || v_ref || ')' ELSE '' END ||
            CASE WHEN v_notes IS NOT NULL THEN ' — ' || v_notes ELSE '' END, 500)
    );

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
        v_pay.student_id,
        'Refund Processed: ' || COALESCE(v_batch.name, 'Batch Fee'),
        'Your manual UPI refund of Rs. ' || v_amount_inr::text || ' for "' || COALESCE(v_batch.name, 'batch') ||
        '" has been marked refunded.' ||
        CASE WHEN v_ref IS NOT NULL THEN ' Reference: ' || v_ref || '.' ELSE '' END,
        'success'::public.notification_type,
        '/student/my-batches'
    );

    IF v_student.email IS NOT NULL AND TRIM(v_student.email) <> '' THEN
        INSERT INTO public.batch_email_outbox (
            to_email, subject, body, send_after, dedupe_key, batch_id, student_id
        ) VALUES (
            v_student.email,
            'Refund Completed: ' || COALESCE(v_batch.name, 'Batch Fee'),
            'Hello ' || COALESCE(v_student.full_name, 'Student') || E',\n\nYour manual UPI refund of Rs. ' ||
            v_amount_inr::text || ' for "' || COALESCE(v_batch.name, 'batch') || '" has been completed.' ||
            CASE WHEN v_ref IS NOT NULL THEN E'\nRefund Reference: ' || v_ref ELSE '' END ||
            CASE WHEN v_notes IS NOT NULL THEN E'\nNotes: ' || v_notes ELSE '' END,
            v_ts,
            'batch_refunded:' || v_pay.id::text,
            v_pay.batch_id,
            v_pay.student_id
        )
        ON CONFLICT (dedupe_key) DO NOTHING;
    END IF;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_payment_refunded',
        'payment',
        v_pay.id,
        jsonb_build_object(
            'batch_id', v_pay.batch_id,
            'student_id', v_pay.student_id,
            'refund_reference', v_ref,
            'amount_inr', v_amount_inr
        )
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'already_refunded', FALSE,
        'payment_id', v_pay.id,
        'refunded_at', v_ts
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_mark_payment_refunded(UUID, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_mark_payment_refunded(UUID, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;
