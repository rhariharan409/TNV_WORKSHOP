-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 1 / PART 1A — SCHEMA)
-- Migration: 20240101000040_batch_learning_part1a_schema.sql
-- Additive-only: keeps self-paced courses, enrollments, payments, live sessions,
-- assignments, examinations, grading_configs, and certificates working identically.
-- ==============================================================================

-- 1. Courses delivery mode (additive, default 'self_paced')
ALTER TABLE public.courses
    ADD COLUMN IF NOT EXISTS delivery_mode TEXT NOT NULL DEFAULT 'self_paced';

DO $$
BEGIN
    ALTER TABLE public.courses
        DROP CONSTRAINT IF EXISTS courses_delivery_mode_check;
    ALTER TABLE public.courses
        ADD CONSTRAINT courses_delivery_mode_check
        CHECK (delivery_mode IN ('self_paced', 'batch'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END
$$;

-- 2. Trigger helper for updated_at on new batch tables
CREATE OR REPLACE FUNCTION public._batch_touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

-- 3. New table: public.batches
CREATE TABLE IF NOT EXISTS public.batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (LENGTH(TRIM(name)) > 0),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'open', 'running', 'completed', 'cancelled')),
    seats_total INT NOT NULL CHECK (seats_total >= 1),
    enrollment_opens_at TIMESTAMPTZ NOT NULL,
    enrollment_closes_at TIMESTAMPTZ NOT NULL,
    starts_on TIMESTAMPTZ NOT NULL,
    ends_on TIMESTAMPTZ NOT NULL,
    timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    mode TEXT NOT NULL DEFAULT 'online'
        CHECK (mode IN ('online', 'in_person', 'hybrid')),
    venue TEXT,
    meeting_link TEXT,
    is_paid BOOLEAN NOT NULL DEFAULT FALSE,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    waitlist_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    seat_hold_hours INT NOT NULL DEFAULT 48 CHECK (seat_hold_hours >= 1),
    requires_approval BOOLEAN NOT NULL DEFAULT FALSE,
    late_after_minutes INT NOT NULL DEFAULT 10 CHECK (late_after_minutes >= 0),
    late_penalty_percent_per_day NUMERIC(5, 2) NOT NULL DEFAULT 20
        CHECK (late_penalty_percent_per_day >= 0 AND late_penalty_percent_per_day <= 100),
    late_cutoff_days INT NOT NULL DEFAULT 3 CHECK (late_cutoff_days >= 0),
    pass_credits NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (pass_credits >= 0),
    min_attendance_percent NUMERIC(5, 2)
        CHECK (min_attendance_percent IS NULL OR (min_attendance_percent >= 0 AND min_attendance_percent <= 100)),
    results_published_at TIMESTAMPTZ,
    finalized_at TIMESTAMPTZ,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT batches_enrollment_window_check CHECK (enrollment_opens_at <= enrollment_closes_at),
    CONSTRAINT batches_timeline_order_check CHECK (enrollment_closes_at <= starts_on AND starts_on < ends_on)
);

CREATE INDEX IF NOT EXISTS idx_batches_course_id ON public.batches(course_id);
CREATE INDEX IF NOT EXISTS idx_batches_status ON public.batches(status);
CREATE INDEX IF NOT EXISTS idx_batches_starts_on ON public.batches(starts_on);

DROP TRIGGER IF EXISTS trg_batches_updated_at ON public.batches;
CREATE TRIGGER trg_batches_updated_at
    BEFORE UPDATE ON public.batches
    FOR EACH ROW
    EXECUTE FUNCTION public._batch_touch_updated_at();

-- 4. Additive batch_id columns on existing reused tables
ALTER TABLE public.live_sessions
    ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE;

ALTER TABLE public.assignments
    ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE;

ALTER TABLE public.examinations
    ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE;

ALTER TABLE public.certificates
    ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL;

ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_live_sessions_batch_id ON public.live_sessions(batch_id) WHERE batch_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_assignments_batch_id ON public.assignments(batch_id) WHERE batch_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_examinations_batch_id ON public.examinations(batch_id) WHERE batch_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_certificates_batch_id ON public.certificates(batch_id) WHERE batch_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_batch_id ON public.payments(batch_id) WHERE batch_id IS NOT NULL;

-- 5. New table: public.batch_enrollments (separate from course_enrollments)
CREATE TABLE IF NOT EXISTS public.batch_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'reserved'
        CHECK (status IN ('reserved', 'confirmed', 'waitlisted', 'cancelled', 'expired', 'completed', 'removed')),
    reserved_until TIMESTAMPTZ,
    payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    cancelled_at TIMESTAMPTZ,
    cancel_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_batch_enrollment_student UNIQUE (batch_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_batch_enrollments_batch_status ON public.batch_enrollments(batch_id, status);
CREATE INDEX IF NOT EXISTS idx_batch_enrollments_student_id ON public.batch_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_batch_enrollments_waitlist_order ON public.batch_enrollments(batch_id, created_at, id)
    WHERE status = 'waitlisted';

DROP TRIGGER IF EXISTS trg_batch_enrollments_updated_at ON public.batch_enrollments;
CREATE TRIGGER trg_batch_enrollments_updated_at
    BEFORE UPDATE ON public.batch_enrollments
    FOR EACH ROW
    EXECUTE FUNCTION public._batch_touch_updated_at();

-- 6. New table: public.batch_items (single source of truth for schedule, release, reminders & credits)
CREATE TABLE IF NOT EXISTS public.batch_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('lesson', 'live_class', 'assignment', 'exam')),
    ref_id UUID NOT NULL,
    title TEXT NOT NULL CHECK (LENGTH(TRIM(title)) > 0),
    opens_at TIMESTAMPTZ NOT NULL,
    closes_at TIMESTAMPTZ,
    credits_max NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (credits_max >= 0),
    is_mandatory BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT batch_items_window_check CHECK (closes_at IS NULL OR closes_at >= opens_at),
    CONSTRAINT unique_batch_item_kind_ref UNIQUE (batch_id, kind, ref_id)
);

CREATE INDEX IF NOT EXISTS idx_batch_items_batch_opens ON public.batch_items(batch_id, opens_at);
CREATE INDEX IF NOT EXISTS idx_batch_items_opens_at ON public.batch_items(opens_at);
CREATE INDEX IF NOT EXISTS idx_batch_items_closes_at ON public.batch_items(closes_at) WHERE closes_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_batch_items_ref_id ON public.batch_items(ref_id);

DROP TRIGGER IF EXISTS trg_batch_items_updated_at ON public.batch_items;
CREATE TRIGGER trg_batch_items_updated_at
    BEFORE UPDATE ON public.batch_items
    FOR EACH ROW
    EXECUTE FUNCTION public._batch_touch_updated_at();

-- 7. New table: public.batch_credit_ledger (upsert by item + student)
CREATE TABLE IF NOT EXISTS public.batch_credit_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    batch_item_id UUID NOT NULL REFERENCES public.batch_items(id) ON DELETE CASCADE,
    credits_awarded NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (credits_awarded >= 0),
    credits_max NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (credits_max >= 0),
    reason TEXT NOT NULL
        CHECK (reason IN ('present', 'late', 'absent', 'excused', 'submitted', 'submitted_late', 'missed', 'graded', 'override')),
    source TEXT NOT NULL DEFAULT 'system'
        CHECK (source IN ('system', 'instructor', 'admin')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_batch_credit_ledger_item_student UNIQUE (batch_item_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_batch_credit_ledger_batch_student ON public.batch_credit_ledger(batch_id, student_id);
CREATE INDEX IF NOT EXISTS idx_batch_credit_ledger_student_id ON public.batch_credit_ledger(student_id);
CREATE INDEX IF NOT EXISTS idx_batch_credit_ledger_batch_item_id ON public.batch_credit_ledger(batch_item_id);

-- 8. New table: public.batch_credit_audit
CREATE TABLE IF NOT EXISTS public.batch_credit_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ledger_id UUID NOT NULL REFERENCES public.batch_credit_ledger(id) ON DELETE CASCADE,
    old_value NUMERIC(10, 2),
    new_value NUMERIC(10, 2) NOT NULL,
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reason TEXT NOT NULL CHECK (LENGTH(TRIM(reason)) > 0),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_batch_credit_audit_ledger_id ON public.batch_credit_audit(ledger_id);

-- 9. New table: public.batch_excuse_requests
CREATE TABLE IF NOT EXISTS public.batch_excuse_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    batch_item_id UUID NOT NULL REFERENCES public.batch_items(id) ON DELETE CASCADE,
    reason TEXT NOT NULL CHECK (LENGTH(TRIM(reason)) > 0),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    decided_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_batch_excuse_requests_batch_status ON public.batch_excuse_requests(batch_id, status);
CREATE INDEX IF NOT EXISTS idx_batch_excuse_requests_student_id ON public.batch_excuse_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_batch_excuse_requests_batch_item_id ON public.batch_excuse_requests(batch_item_id);

-- 10. New table: public.batch_calendar_tokens
CREATE TABLE IF NOT EXISTS public.batch_calendar_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_batch_calendar_tokens_student_id ON public.batch_calendar_tokens(student_id);
CREATE INDEX IF NOT EXISTS idx_batch_calendar_tokens_batch_id ON public.batch_calendar_tokens(batch_id);

-- 11. New table: public.batch_notification_log
CREATE TABLE IF NOT EXISTS public.batch_notification_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_item_id UUID REFERENCES public.batch_items(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_batch_notification_item_student_type UNIQUE (batch_item_id, student_id, type)
);

CREATE INDEX IF NOT EXISTS idx_batch_notification_log_student_id ON public.batch_notification_log(student_id);
CREATE INDEX IF NOT EXISTS idx_batch_notification_log_batch_item_id ON public.batch_notification_log(batch_item_id)
    WHERE batch_item_id IS NOT NULL;

-- 12. New table: public.batch_schedule_changes
CREATE TABLE IF NOT EXISTS public.batch_schedule_changes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_item_id UUID NOT NULL REFERENCES public.batch_items(id) ON DELETE CASCADE,
    old_opens_at TIMESTAMPTZ,
    old_closes_at TIMESTAMPTZ,
    new_opens_at TIMESTAMPTZ,
    new_closes_at TIMESTAMPTZ,
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_batch_schedule_changes_batch_item_id ON public.batch_schedule_changes(batch_item_id);

-- 13. Allowed constraint/index updates on certificates & payments (Decision #1)
-- Certificates: self-paced keeps unique(student_id, course_id) WHERE batch_id IS NULL;
-- batches get unique(student_id, batch_id) WHERE batch_id IS NOT NULL.
DROP INDEX IF EXISTS public.unique_student_course_certificate;
CREATE UNIQUE INDEX unique_student_course_certificate
    ON public.certificates(student_id, course_id)
    WHERE course_id IS NOT NULL AND batch_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS unique_student_batch_certificate
    ON public.certificates(student_id, batch_id)
    WHERE batch_id IS NOT NULL;

-- Payments: self-paced preserves one pending/open intent per (course_id, student_id) WHERE batch_id IS NULL;
-- batches get equivalent indexes per (student_id, batch_id) WHERE batch_id IS NOT NULL.
-- Global UTR (unique_payments_utr_global) and reference_code (unique_payments_reference_code) remain global.
DROP INDEX IF EXISTS public.unique_payments_pending_course_student;
CREATE UNIQUE INDEX unique_payments_pending_course_student
    ON public.payments(course_id, student_id)
    WHERE course_id IS NOT NULL
      AND batch_id IS NULL
      AND status IN ('pending'::public.payment_status, 'pending_review'::public.payment_status);

DROP INDEX IF EXISTS public.unique_payments_open_intent_course_student;
CREATE UNIQUE INDEX unique_payments_open_intent_course_student
    ON public.payments(course_id, student_id)
    WHERE course_id IS NOT NULL
      AND batch_id IS NULL
      AND status = 'awaiting_proof'::public.payment_status;

CREATE UNIQUE INDEX IF NOT EXISTS unique_payments_pending_batch_student
    ON public.payments(student_id, batch_id)
    WHERE batch_id IS NOT NULL
      AND status IN ('pending'::public.payment_status, 'pending_review'::public.payment_status);

CREATE UNIQUE INDEX IF NOT EXISTS unique_payments_open_intent_batch_student
    ON public.payments(student_id, batch_id)
    WHERE batch_id IS NOT NULL
      AND status = 'awaiting_proof'::public.payment_status;

-- 14. Helper membership function (needed by base batch RLS policies)
CREATE OR REPLACE FUNCTION public.is_batch_member(
    p_batch_id UUID,
    p_user_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT CASE
        WHEN p_batch_id IS NULL OR p_user_id IS NULL THEN FALSE
        ELSE EXISTS (
            SELECT 1
            FROM public.batch_enrollments be
            WHERE be.batch_id = p_batch_id
              AND be.student_id = p_user_id
              AND be.status IN ('confirmed', 'completed')
        )
    END;
$$;

REVOKE ALL ON FUNCTION public.is_batch_member(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_batch_member(UUID, UUID) TO authenticated;

-- 15. Enable Row-Level Security & Base Policies on all new batch tables
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_credit_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_excuse_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_calendar_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_schedule_changes ENABLE ROW LEVEL SECURITY;

-- batches RLS
DROP POLICY IF EXISTS "Batches select policy" ON public.batches;
CREATE POLICY "Batches select policy"
    ON public.batches FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR status IN ('open', 'running')
        OR EXISTS (
            SELECT 1 FROM public.batch_enrollments be
            WHERE be.batch_id = batches.id AND be.student_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Staff manage batches" ON public.batches;
CREATE POLICY "Staff manage batches"
    ON public.batches FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
    );

-- batch_enrollments RLS (Students read own only; writes go through SECURITY DEFINER RPCs)
DROP POLICY IF EXISTS "Batch enrollments select policy" ON public.batch_enrollments;
CREATE POLICY "Batch enrollments select policy"
    ON public.batch_enrollments FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_enrollments.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );

DROP POLICY IF EXISTS "Staff manage batch enrollments" ON public.batch_enrollments;
CREATE POLICY "Staff manage batch enrollments"
    ON public.batch_enrollments FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_enrollments.batch_id
              AND public.is_assigned_admin(b.course_id)
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_enrollments.batch_id
              AND public.is_assigned_admin(b.course_id)
        )
    );

-- batch_items RLS (Confirmed/completed students read own batch items; staff read/write course-scoped)
DROP POLICY IF EXISTS "Batch items select policy" ON public.batch_items;
CREATE POLICY "Batch items select policy"
    ON public.batch_items FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_items.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
        OR public.is_batch_member(batch_items.batch_id, auth.uid())
    );

DROP POLICY IF EXISTS "Staff manage batch items" ON public.batch_items;
CREATE POLICY "Staff manage batch items"
    ON public.batch_items FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_items.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_items.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );

-- batch_credit_ledger RLS
DROP POLICY IF EXISTS "Batch credit ledger select policy" ON public.batch_credit_ledger;
CREATE POLICY "Batch credit ledger select policy"
    ON public.batch_credit_ledger FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_credit_ledger.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );

DROP POLICY IF EXISTS "Staff manage batch credit ledger" ON public.batch_credit_ledger;
CREATE POLICY "Staff manage batch credit ledger"
    ON public.batch_credit_ledger FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_credit_ledger.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_credit_ledger.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );

-- batch_credit_audit RLS
DROP POLICY IF EXISTS "Batch credit audit select policy" ON public.batch_credit_audit;
CREATE POLICY "Batch credit audit select policy"
    ON public.batch_credit_audit FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.batch_credit_ledger l
            JOIN public.batches b ON b.id = l.batch_id
            WHERE l.id = batch_credit_audit.ledger_id
              AND (
                  l.student_id = auth.uid()
                  OR public.is_assigned_admin(b.course_id)
                  OR public.is_assigned_instructor(b.course_id)
              )
        )
    );

DROP POLICY IF EXISTS "Staff insert batch credit audit" ON public.batch_credit_audit;
CREATE POLICY "Staff insert batch credit audit"
    ON public.batch_credit_audit FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.batch_credit_ledger l
            JOIN public.batches b ON b.id = l.batch_id
            WHERE l.id = batch_credit_audit.ledger_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );

-- batch_excuse_requests RLS
DROP POLICY IF EXISTS "Batch excuse requests select policy" ON public.batch_excuse_requests;
CREATE POLICY "Batch excuse requests select policy"
    ON public.batch_excuse_requests FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_excuse_requests.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );

DROP POLICY IF EXISTS "Students submit own batch excuse requests" ON public.batch_excuse_requests;
CREATE POLICY "Students submit own batch excuse requests"
    ON public.batch_excuse_requests FOR INSERT
    TO authenticated
    WITH CHECK (
        student_id = auth.uid()
        AND status = 'pending'
        AND decided_by IS NULL
        AND decided_at IS NULL
        AND public.is_batch_member(batch_id, auth.uid())
    );

DROP POLICY IF EXISTS "Staff decide batch excuse requests" ON public.batch_excuse_requests;
CREATE POLICY "Staff decide batch excuse requests"
    ON public.batch_excuse_requests FOR UPDATE
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_excuse_requests.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.batches b
            WHERE b.id = batch_excuse_requests.batch_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );

-- batch_calendar_tokens RLS
DROP POLICY IF EXISTS "Batch calendar tokens own or super admin" ON public.batch_calendar_tokens;
CREATE POLICY "Batch calendar tokens own or super admin"
    ON public.batch_calendar_tokens FOR ALL
    TO authenticated
    USING (
        student_id = auth.uid() OR public.is_super_admin()
    )
    WITH CHECK (
        student_id = auth.uid() OR public.is_super_admin()
    );

-- batch_notification_log RLS
DROP POLICY IF EXISTS "Batch notification log select policy" ON public.batch_notification_log;
CREATE POLICY "Batch notification log select policy"
    ON public.batch_notification_log FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR (
            batch_item_id IS NOT NULL
            AND EXISTS (
                SELECT 1
                FROM public.batch_items bi
                JOIN public.batches b ON b.id = bi.batch_id
                WHERE bi.id = batch_notification_log.batch_item_id
                  AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
            )
        )
    );

-- batch_schedule_changes RLS
DROP POLICY IF EXISTS "Batch schedule changes select policy" ON public.batch_schedule_changes;
CREATE POLICY "Batch schedule changes select policy"
    ON public.batch_schedule_changes FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            WHERE bi.id = batch_schedule_changes.batch_item_id
              AND (
                  public.is_assigned_admin(b.course_id)
                  OR public.is_assigned_instructor(b.course_id)
                  OR public.is_batch_member(b.id, auth.uid())
              )
        )
    );

DROP POLICY IF EXISTS "Staff insert batch schedule changes" ON public.batch_schedule_changes;
CREATE POLICY "Staff insert batch schedule changes"
    ON public.batch_schedule_changes FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            WHERE bi.id = batch_schedule_changes.batch_item_id
              AND (public.is_assigned_admin(b.course_id) OR public.is_assigned_instructor(b.course_id))
        )
    );
