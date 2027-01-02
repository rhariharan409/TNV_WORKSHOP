-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 1 / PART 1A — RPCS)
-- Migration: 20240101000041_batch_learning_part1a_rpcs.sql
-- Additive-only: keeps self-paced RPCs untouched (except landing RPC delivery_mode
-- filter excluding batch courses). All SECURITY DEFINER functions set search_path
-- = public and perform explicit caller role/ownership checks.
-- ==============================================================================

-- 1. Exclude batch courses from public landing course-book aggregates
DROP FUNCTION IF EXISTS public.get_public_course_enrollment_counts();

CREATE OR REPLACE FUNCTION public.get_public_course_enrollment_counts()
RETURNS TABLE (
    course_id UUID,
    enrolled_count INT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        c.id AS course_id,
        COUNT(ce.id)::INT AS enrolled_count
    FROM public.courses c
    LEFT JOIN public.course_enrollments ce
        ON ce.course_id = c.id
        AND COALESCE(LOWER(ce.status::text), 'active') NOT IN ('rejected', 'cancelled')
    WHERE
        c.is_published = TRUE
        AND COALESCE(LOWER(c.status), 'published') NOT IN ('draft', 'archived')
        AND COALESCE(c.delivery_mode, 'self_paced') = 'self_paced'
    GROUP BY c.id;
$$;

REVOKE ALL ON FUNCTION public.get_public_course_enrollment_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_course_enrollment_counts() TO anon, authenticated;

DROP FUNCTION IF EXISTS public.get_public_course_book_modules(UUID[]);

CREATE OR REPLACE FUNCTION public.get_public_course_book_modules(
    p_course_ids UUID[] DEFAULT NULL
)
RETURNS TABLE (
    course_id UUID,
    module_id UUID,
    module_title TEXT,
    order_index INT,
    session_count BIGINT,
    translations JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        m.course_id,
        m.id AS module_id,
        m.title AS module_title,
        m.order_index,
        COUNT(s.id)::BIGINT AS session_count,
        COALESCE(m.translations, '{}'::jsonb) AS translations
    FROM public.modules m
    INNER JOIN public.courses c
        ON c.id = m.course_id
    LEFT JOIN public.sessions s
        ON s.module_id = m.id
        AND s.is_published = TRUE
    WHERE
        c.is_published = TRUE
        AND COALESCE(LOWER(c.status), 'published') NOT IN ('draft', 'archived')
        AND COALESCE(c.delivery_mode, 'self_paced') = 'self_paced'
        AND m.is_published = TRUE
        AND (p_course_ids IS NULL OR m.course_id = ANY(p_course_ids))
    GROUP BY m.course_id, m.id, m.title, m.order_index, m.translations
    ORDER BY m.course_id, m.order_index ASC, m.created_at ASC;
$$;

REVOKE ALL ON FUNCTION public.get_public_course_book_modules(UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_course_book_modules(UUID[]) TO anon, authenticated;

-- 2. Clock & window helpers
CREATE OR REPLACE FUNCTION public.get_server_time()
RETURNS TIMESTAMPTZ
LANGUAGE sql
STABLE
AS $$
    SELECT timezone('utc'::text, now());
$$;

GRANT EXECUTE ON FUNCTION public.get_server_time() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.batch_item_is_open(
    p_batch_item_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(
        EXISTS (
            SELECT 1
            FROM public.batch_items bi
            WHERE bi.id = p_batch_item_id
              AND bi.opens_at <= COALESCE(p_now, timezone('utc'::text, now()))
              AND (
                  bi.closes_at IS NULL
                  OR bi.closes_at >= COALESCE(p_now, timezone('utc'::text, now()))
              )
        ),
        FALSE
    );
$$;

REVOKE ALL ON FUNCTION public.batch_item_is_open(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_item_is_open(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_seats_used(
    p_batch_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS INT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COUNT(*)::INT
    FROM public.batch_enrollments be
    WHERE be.batch_id = p_batch_id
      AND (
          be.status = 'confirmed'
          OR (
              be.status = 'reserved'
              AND (be.reserved_until IS NULL OR be.reserved_until > COALESCE(p_now, timezone('utc'::text, now())))
          )
      );
$$;

REVOKE ALL ON FUNCTION public.batch_seats_used(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_seats_used(UUID, TIMESTAMPTZ) TO authenticated;

-- 3. Internal Waitlist Promotion & Reservation Expiry helpers (not directly exposed to arbitrary callers)
CREATE OR REPLACE FUNCTION public._batch_promote_waitlist_internal(
    p_batch_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_used INT;
    v_free INT;
    v_promoted INT := 0;
    v_row RECORD;
    v_new_status TEXT;
    v_reserved_until TIMESTAMPTZ;
    v_title TEXT;
    v_msg TEXT;
    v_type TEXT;
BEGIN
    SELECT * INTO v_batch
    FROM public.batches
    WHERE id = p_batch_id
    FOR UPDATE;

    IF v_batch.id IS NULL THEN
        RETURN 0;
    END IF;

    IF v_batch.status NOT IN ('open', 'running') THEN
        RETURN 0;
    END IF;

    v_used := public.batch_seats_used(p_batch_id, v_ts);
    v_free := GREATEST(0, v_batch.seats_total - v_used);

    IF v_free <= 0 THEN
        RETURN 0;
    END IF;

    FOR v_row IN
        SELECT be.id, be.student_id
        FROM public.batch_enrollments be
        WHERE be.batch_id = p_batch_id
          AND be.status = 'waitlisted'
        ORDER BY be.created_at ASC, be.id ASC
        LIMIT v_free
        FOR UPDATE SKIP LOCKED
    LOOP
        IF v_batch.is_paid OR v_batch.requires_approval THEN
            v_new_status := 'reserved';
            v_reserved_until := v_ts + make_interval(hours => GREATEST(1, COALESCE(v_batch.seat_hold_hours, 48)));
            v_title := 'Batch Seat Reserved From Waitlist';
            IF v_batch.is_paid THEN
                v_msg := 'A seat opened in batch "' || v_batch.name || '". Complete payment before ' ||
                         TO_CHAR(v_reserved_until AT TIME ZONE v_batch.timezone, 'DD Mon YYYY HH24:MI') ||
                         ' (' || v_batch.timezone || ') to keep your spot.';
            ELSE
                v_msg := 'A seat opened in batch "' || v_batch.name || '". Your spot is reserved pending admin approval.';
            END IF;
            v_type := 'info';
        ELSE
            v_new_status := 'confirmed';
            v_reserved_until := NULL;
            v_title := 'Batch Enrollment Confirmed';
            v_msg := 'A seat opened in batch "' || v_batch.name || '" and your enrollment is now confirmed.';
            v_type := 'success';
        END IF;

        UPDATE public.batch_enrollments
        SET status = v_new_status,
            reserved_until = v_reserved_until,
            joined_at = CASE WHEN v_new_status = 'confirmed' THEN v_ts ELSE joined_at END,
            updated_at = v_ts
        WHERE id = v_row.id;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_row.student_id,
            v_title,
            v_msg,
            v_type::public.notification_type,
            '/student/batches/' || p_batch_id::text
        );

        v_promoted := v_promoted + 1;
    END LOOP;

    RETURN v_promoted;
END;
$$;

REVOKE ALL ON FUNCTION public._batch_promote_waitlist_internal(UUID, TIMESTAMPTZ) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public._batch_expire_unpaid_reservations_internal(
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS TABLE (
    expired_count INT,
    promoted_count INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_expired INT := 0;
    v_promoted INT := 0;
    v_batch_ids UUID[];
    v_b_id UUID;
    v_rec RECORD;
BEGIN
    v_batch_ids := ARRAY[]::UUID[];

    FOR v_rec IN
        SELECT be.id, be.batch_id, be.student_id, be.payment_id, b.name AS batch_name
        FROM public.batch_enrollments be
        JOIN public.batches b ON b.id = be.batch_id
        WHERE be.status = 'reserved'
          AND be.reserved_until IS NOT NULL
          AND be.reserved_until <= v_ts
        ORDER BY be.reserved_until ASC
        FOR UPDATE OF be SKIP LOCKED
    LOOP
        UPDATE public.batch_enrollments
        SET status = 'expired',
            reserved_until = NULL,
            updated_at = v_ts
        WHERE id = v_rec.id;

        -- Expire any open awaiting_proof payment intents for this batch + student
        PERFORM set_config('app.payment_audit_action', 'expire', true);
        PERFORM set_config('app.payment_audit_notes', 'Batch seat hold expired', true);
        UPDATE public.payments
        SET status = 'expired'::public.payment_status,
            updated_at = v_ts
        WHERE batch_id = v_rec.batch_id
          AND student_id = v_rec.student_id
          AND status = 'awaiting_proof'::public.payment_status;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_rec.student_id,
            'Batch Seat Reservation Expired',
            'Your reserved seat hold for batch "' || v_rec.batch_name || '" has expired. You may re-enroll if seats or waitlist spots are open.',
            'warning'::public.notification_type,
            '/student/batches/' || v_rec.batch_id::text
        );

        v_expired := v_expired + 1;
        IF NOT (v_rec.batch_id = ANY(v_batch_ids)) THEN
            v_batch_ids := array_append(v_batch_ids, v_rec.batch_id);
        END IF;
    END LOOP;

    IF array_length(v_batch_ids, 1) IS NOT NULL THEN
        FOREACH v_b_id IN ARRAY v_batch_ids
        LOOP
            v_promoted := v_promoted + public._batch_promote_waitlist_internal(v_b_id, v_ts);
        END LOOP;
    END IF;

    RETURN QUERY SELECT v_expired, v_promoted;
END;
$$;

REVOKE ALL ON FUNCTION public._batch_expire_unpaid_reservations_internal(TIMESTAMPTZ) FROM PUBLIC;

-- Public staff RPC wrappers for waitlist promotion & reservation expiry
CREATE OR REPLACE FUNCTION public.promote_waitlist(
    p_batch_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_course_id UUID;
BEGIN
    SELECT course_id INTO v_course_id FROM public.batches WHERE id = p_batch_id;
    IF v_course_id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        auth.uid() IS NULL
        OR public.is_super_admin()
        OR public.is_assigned_admin(v_course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden: Staff permission required to promote waitlist';
    END IF;

    RETURN public._batch_promote_waitlist_internal(p_batch_id, p_now);
END;
$$;

REVOKE ALL ON FUNCTION public.promote_waitlist(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.promote_waitlist(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.expire_unpaid_reservations(
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS TABLE (
    expired_count INT,
    promoted_count INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT (
        auth.uid() IS NULL
        OR public.is_super_admin()
        OR public.is_admin()
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin permission required to expire reservations';
    END IF;

    RETURN QUERY SELECT * FROM public._batch_expire_unpaid_reservations_internal(p_now);
END;
$$;

REVOKE ALL ON FUNCTION public.expire_unpaid_reservations(TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.expire_unpaid_reservations(TIMESTAMPTZ) TO authenticated;

-- 4. Lazy seat-summary read (triggers safety-net expiry + promotion first)
CREATE OR REPLACE FUNCTION public.get_batch_seat_summary(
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
    v_used INT;
    v_waitlisted INT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    PERFORM public._batch_expire_unpaid_reservations_internal(v_ts);
    PERFORM public._batch_promote_waitlist_internal(p_batch_id, v_ts);

    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
        OR v_batch.status IN ('open', 'running')
        OR EXISTS (
            SELECT 1 FROM public.batch_enrollments be
            WHERE be.batch_id = p_batch_id AND be.student_id = v_uid
        )
    ) THEN
        RAISE EXCEPTION 'Forbidden: Batch not accessible';
    END IF;

    v_used := public.batch_seats_used(p_batch_id, v_ts);

    SELECT COUNT(*)::INT INTO v_waitlisted
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND status = 'waitlisted';

    RETURN jsonb_build_object(
        'batch_id', p_batch_id,
        'seats_total', v_batch.seats_total,
        'seats_used', v_used,
        'seats_available', GREATEST(0, v_batch.seats_total - v_used),
        'waitlisted_count', v_waitlisted
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_batch_seat_summary(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_batch_seat_summary(UUID, TIMESTAMPTZ) TO authenticated;

-- 5. Atomic Student Enrollment & Cancellation RPCs
CREATE OR REPLACE FUNCTION public.enroll_in_batch(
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
    v_existing public.batch_enrollments%ROWTYPE;
    v_used INT;
    v_new_status TEXT;
    v_reserved_until TIMESTAMPTZ;
    v_enr_id UUID;
    v_waitlist_pos INT := NULL;
    v_code TEXT;
    v_msg TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_uid AND COALESCE(p.is_suspended, FALSE) = TRUE) THEN
        RAISE EXCEPTION 'Your account is suspended';
    END IF;

    -- Safety net: clear expired holds and promote existing waitlisted students first
    PERFORM public._batch_expire_unpaid_reservations_internal(v_ts);

    -- Lock the batch row to guarantee atomic seat accounting under concurrent requests
    SELECT * INTO v_batch
    FROM public.batches
    WHERE id = p_batch_id
    FOR UPDATE;

    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF v_batch.status NOT IN ('open', 'running') THEN
        RAISE EXCEPTION 'Batch is not open for enrollment (status: %)', v_batch.status;
    END IF;

    IF v_ts < v_batch.enrollment_opens_at OR v_ts > v_batch.enrollment_closes_at THEN
        RAISE EXCEPTION 'Batch enrollment window is closed';
    END IF;

    PERFORM public._batch_promote_waitlist_internal(p_batch_id, v_ts);

    SELECT * INTO v_existing
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND student_id = v_uid
    FOR UPDATE;

    IF v_existing.id IS NOT NULL THEN
        IF v_existing.status = 'removed' THEN
            RAISE EXCEPTION 'You were removed from this batch and cannot re-enroll';
        ELSIF v_existing.status IN ('confirmed', 'reserved', 'waitlisted', 'completed') THEN
            RETURN jsonb_build_object(
                'success', TRUE,
                'code', 'ALREADY_ENROLLED',
                'status', v_existing.status,
                'enrollment_id', v_existing.id,
                'reserved_until', v_existing.reserved_until,
                'seats_used', public.batch_seats_used(p_batch_id, v_ts),
                'seats_total', v_batch.seats_total,
                'message', 'You already have an active batch status (' || v_existing.status || ').'
            );
        END IF;
    END IF;

    v_used := public.batch_seats_used(p_batch_id, v_ts);

    IF v_used < v_batch.seats_total THEN
        IF v_batch.is_paid OR v_batch.requires_approval THEN
            v_new_status := 'reserved';
            v_reserved_until := v_ts + make_interval(hours => GREATEST(1, COALESCE(v_batch.seat_hold_hours, 48)));
            v_code := 'RESERVED';
            v_msg := CASE
                WHEN v_batch.is_paid THEN 'Seat reserved. Complete payment within your hold window to confirm.'
                ELSE 'Seat reserved pending approval.'
            END;
        ELSE
            v_new_status := 'confirmed';
            v_reserved_until := NULL;
            v_code := 'CONFIRMED';
            v_msg := 'Enrollment confirmed for "' || v_batch.name || '".';
        END IF;
    ELSIF v_batch.waitlist_enabled THEN
        v_new_status := 'waitlisted';
        v_reserved_until := NULL;
        v_code := 'WAITLISTED';
        v_msg := 'Batch is currently full. You have been added to the waitlist.';
    ELSE
        RAISE EXCEPTION 'BATCH_FULL';
    END IF;

    IF v_existing.id IS NULL THEN
        INSERT INTO public.batch_enrollments (
            batch_id, student_id, status, reserved_until, joined_at, cancelled_at, cancel_reason, created_at, updated_at
        )
        VALUES (
            p_batch_id, v_uid, v_new_status, v_reserved_until, v_ts, NULL, NULL, v_ts, v_ts
        )
        RETURNING id INTO v_enr_id;
    ELSE
        UPDATE public.batch_enrollments
        SET status = v_new_status,
            reserved_until = v_reserved_until,
            payment_id = NULL,
            joined_at = v_ts,
            cancelled_at = NULL,
            cancel_reason = NULL,
            created_at = CASE WHEN v_new_status = 'waitlisted' THEN v_ts ELSE created_at END,
            updated_at = v_ts
        WHERE id = v_existing.id
        RETURNING id INTO v_enr_id;
    END IF;

    IF v_new_status = 'waitlisted' THEN
        SELECT COUNT(*)::INT INTO v_waitlist_pos
        FROM public.batch_enrollments w
        JOIN public.batch_enrollments target ON target.id = v_enr_id
        WHERE w.batch_id = p_batch_id
          AND w.status = 'waitlisted'
          AND (w.created_at, w.id) <= (target.created_at, target.id);
    END IF;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
        v_uid,
        CASE
            WHEN v_new_status = 'confirmed' THEN 'Batch Enrollment Confirmed'
            WHEN v_new_status = 'reserved' THEN 'Batch Seat Reserved'
            ELSE 'Added to Batch Waitlist'
        END,
        v_msg,
        'info'::public.notification_type,
        '/student/batches/' || p_batch_id::text
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'code', v_code,
        'status', v_new_status,
        'enrollment_id', v_enr_id,
        'reserved_until', v_reserved_until,
        'waitlist_position', v_waitlist_pos,
        'seats_used', public.batch_seats_used(p_batch_id, v_ts),
        'seats_total', v_batch.seats_total,
        'message', v_msg
    );
END;
$$;

REVOKE ALL ON FUNCTION public.enroll_in_batch(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enroll_in_batch(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_enrollment(
    p_batch_id UUID,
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
    v_batch public.batches%ROWTYPE;
    v_enr public.batch_enrollments%ROWTYPE;
    v_clean_reason TEXT := NULLIF(LEFT(TRIM(COALESCE(p_reason, '')), 500), '');
    v_was_holding_seat BOOLEAN := FALSE;
    v_promoted INT := 0;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    PERFORM public._batch_expire_unpaid_reservations_internal(v_ts);

    SELECT * INTO v_batch
    FROM public.batches
    WHERE id = p_batch_id
    FOR UPDATE;

    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    SELECT * INTO v_enr
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND student_id = v_uid
    FOR UPDATE;

    IF v_enr.id IS NULL THEN
        RAISE EXCEPTION 'Enrollment not found for this batch';
    END IF;

    IF v_enr.status NOT IN ('reserved', 'confirmed', 'waitlisted') THEN
        RAISE EXCEPTION 'Cannot cancel enrollment with status: %', v_enr.status;
    END IF;

    v_was_holding_seat := v_enr.status IN ('reserved', 'confirmed');

    UPDATE public.batch_enrollments
    SET status = 'cancelled',
        reserved_until = NULL,
        cancelled_at = v_ts,
        cancel_reason = v_clean_reason,
        updated_at = v_ts
    WHERE id = v_enr.id;

    -- Cancel any open awaiting_proof payment intents for this student + batch
    PERFORM set_config('app.payment_audit_action', 'cancel', true);
    PERFORM set_config('app.payment_audit_notes', COALESCE(v_clean_reason, 'Student cancelled batch enrollment'), true);
    UPDATE public.payments
    SET status = 'rejected'::public.payment_status,
        rejection_reason = COALESCE(v_clean_reason, 'Cancelled by student'),
        updated_at = v_ts
    WHERE batch_id = p_batch_id
      AND student_id = v_uid
      AND status = 'awaiting_proof'::public.payment_status;

    IF v_was_holding_seat THEN
        v_promoted := public._batch_promote_waitlist_internal(p_batch_id, v_ts);
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'status', 'cancelled',
        'promoted_count', v_promoted,
        'seats_used', public.batch_seats_used(p_batch_id, v_ts)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_enrollment(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_enrollment(UUID, TEXT, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.leave_batch(
    p_batch_id UUID,
    p_reason TEXT DEFAULT NULL,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN public.cancel_enrollment(p_batch_id, p_reason, p_now);
END;
$$;

REVOKE ALL ON FUNCTION public.leave_batch(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.leave_batch(UUID, TEXT, TIMESTAMPTZ) TO authenticated;

-- 6. Batch Payment Flow RPCs (mirroring 000020 without touching course_enrollments)
CREATE OR REPLACE FUNCTION public.batch_create_payment_intent(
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
    v_existing_enr public.batch_enrollments%ROWTYPE;
    v_enr_result JSONB;
    v_open_intent public.payments%ROWTYPE;
    v_open_count INT;
    v_expected_paise BIGINT;
    v_amount_rupees NUMERIC(10, 2);
    v_vpa TEXT;
    v_org_name TEXT;
    v_alphabet CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    v_ref TEXT;
    v_attempt INT := 0;
    v_upi_link TEXT;
    v_expires TIMESTAMPTZ := v_ts + INTERVAL '30 minutes';
    v_new_payment public.payments%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    PERFORM public._batch_expire_unpaid_reservations_internal(v_ts);

    SELECT * INTO v_batch
    FROM public.batches
    WHERE id = p_batch_id
    FOR UPDATE;

    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT COALESCE(v_batch.is_paid, FALSE) OR COALESCE(v_batch.price, 0) <= 0 THEN
        RAISE EXCEPTION 'Cannot create payment intent for a free batch';
    END IF;

    SELECT * INTO v_existing_enr
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND student_id = v_uid
    FOR UPDATE;

    IF v_existing_enr.id IS NOT NULL AND v_existing_enr.status IN ('confirmed', 'completed') THEN
        RAISE EXCEPTION 'You are already confirmed for this batch';
    END IF;

    -- Ensure caller holds a reserved seat (enroll_in_batch handles waitlist/capacity cleanly)
    IF v_existing_enr.id IS NULL OR v_existing_enr.status IN ('cancelled', 'expired') THEN
        v_enr_result := public.enroll_in_batch(p_batch_id, v_ts);
        IF (v_enr_result->>'status') = 'waitlisted' THEN
            RAISE EXCEPTION 'Batch is full and you have been placed on the waitlist';
        END IF;
        SELECT * INTO v_existing_enr
        FROM public.batch_enrollments
        WHERE batch_id = p_batch_id AND student_id = v_uid
        FOR UPDATE;
    ELSIF v_existing_enr.status = 'waitlisted' THEN
        RAISE EXCEPTION 'You are currently on the waitlist for this batch';
    ELSIF v_existing_enr.status = 'removed' THEN
        RAISE EXCEPTION 'You were removed from this batch';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.payments
        WHERE batch_id = p_batch_id
          AND student_id = v_uid
          AND status::text IN ('pending_review', 'pending')
    ) THEN
        RAISE EXCEPTION 'Your payment proof for this batch is already under review';
    END IF;

    -- Expire caller's stale open intents first
    PERFORM set_config('app.payment_audit_action', 'expire', true);
    PERFORM set_config('app.payment_audit_notes', 'Payment intent expired before new batch checkout', true);
    UPDATE public.payments
    SET status = 'expired'::public.payment_status,
        updated_at = v_ts
    WHERE student_id = v_uid
      AND status = 'awaiting_proof'::public.payment_status
      AND expires_at IS NOT NULL
      AND expires_at <= v_ts;

    -- Reuse active open intent for this student + batch
    SELECT * INTO v_open_intent
    FROM public.payments
    WHERE batch_id = p_batch_id
      AND student_id = v_uid
      AND status = 'awaiting_proof'::public.payment_status
      AND (expires_at IS NULL OR expires_at > v_ts)
    ORDER BY created_at DESC
    LIMIT 1;

    IF v_open_intent.id IS NOT NULL THEN
        RETURN jsonb_build_object(
            'payment_id', v_open_intent.id,
            'upi_link', v_open_intent.upi_link,
            'reference_code', v_open_intent.reference_code,
            'amount', v_open_intent.amount,
            'expected_amount', v_open_intent.expected_amount,
            'expires_at', v_open_intent.expires_at,
            'status', v_open_intent.status::text
        );
    END IF;

    -- Enforce max 3 open intents per student globally
    SELECT COUNT(*) INTO v_open_count
    FROM public.payments
    WHERE student_id = v_uid
      AND status::text = 'awaiting_proof'
      AND (expires_at IS NULL OR expires_at > v_ts);

    IF v_open_count >= 3 THEN
        RAISE EXCEPTION 'You have 3 open payment intents. Complete an existing payment or wait for one to expire before creating another.';
    END IF;

    SELECT NULLIF(TRIM(BOTH '"' FROM value::text), '') INTO v_vpa
    FROM public.admin_settings
    WHERE key = 'payment_upi_id';

    SELECT NULLIF(TRIM(BOTH '"' FROM value::text), '') INTO v_org_name
    FROM public.admin_settings
    WHERE key = 'payment_account_name';

    v_amount_rupees := ROUND(v_batch.price::numeric, 2);
    v_expected_paise := ROUND(v_amount_rupees * 100)::BIGINT;

    LOOP
        v_attempt := v_attempt + 1;
        v_ref := 'TNV-' ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);

        EXIT WHEN NOT EXISTS (
            SELECT 1 FROM public.payments WHERE UPPER(TRIM(reference_code)) = v_ref
        ) OR v_attempt >= 15;
    END LOOP;

    v_upi_link := public._build_upi_link(v_vpa, v_org_name, v_expected_paise, v_ref);

    PERFORM set_config('app.payment_audit_action', 'create_intent', true);
    PERFORM set_config('app.payment_audit_notes', 'Batch payment intent created (' || v_ref || ')', true);

    INSERT INTO public.payments (
        course_id,
        batch_id,
        student_id,
        amount,
        expected_amount,
        currency,
        payment_method,
        reference_code,
        upi_link,
        expires_at,
        status
    )
    VALUES (
        v_batch.course_id,
        p_batch_id,
        v_uid,
        v_amount_rupees,
        v_expected_paise,
        'INR',
        'UPI',
        v_ref,
        v_upi_link,
        v_expires,
        'awaiting_proof'::public.payment_status
    )
    RETURNING * INTO v_new_payment;

    UPDATE public.batch_enrollments
    SET payment_id = v_new_payment.id,
        updated_at = v_ts
    WHERE id = v_existing_enr.id;

    RETURN jsonb_build_object(
        'payment_id', v_new_payment.id,
        'upi_link', v_new_payment.upi_link,
        'reference_code', v_new_payment.reference_code,
        'amount', v_new_payment.amount,
        'expected_amount', v_new_payment.expected_amount,
        'expires_at', v_new_payment.expires_at,
        'status', v_new_payment.status::text
    );
END;
$$;

REVOKE ALL ON FUNCTION public.batch_create_payment_intent(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_create_payment_intent(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_submit_payment_proof(
    p_payment_id UUID,
    p_proof_path TEXT DEFAULT NULL,
    p_utr TEXT DEFAULT NULL,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_payment public.payments%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_student RECORD;
    v_clean_utr TEXT := NULLIF(UPPER(REGEXP_REPLACE(COALESCE(p_utr, ''), '\s+', '', 'g')), '');
    v_clean_proof TEXT := NULLIF(LEFT(TRIM(COALESCE(p_proof_path, '')), 300), '');
    v_amount_label TEXT;
    v_msg TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_payment
    FROM public.payments
    WHERE id = p_payment_id
    FOR UPDATE;

    IF v_payment.id IS NULL OR v_payment.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch payment intent not found';
    END IF;

    IF v_payment.student_id <> v_uid THEN
        RAISE EXCEPTION 'Forbidden: You cannot submit proof for another student''s payment';
    END IF;

    IF v_payment.status::text <> 'awaiting_proof' THEN
        RAISE EXCEPTION 'Proof can only be submitted for a payment in awaiting_proof state (current: %)', v_payment.status::text;
    END IF;

    IF v_payment.expires_at IS NOT NULL AND v_payment.expires_at <= v_ts THEN
        RAISE EXCEPTION 'Payment intent has expired. Please generate a new QR and reference code.';
    END IF;

    IF v_clean_proof IS NULL AND v_clean_utr IS NULL THEN
        RAISE EXCEPTION 'Please upload a payment screenshot or enter your 12-digit UTR number';
    END IF;

    IF v_clean_utr IS NOT NULL AND v_clean_utr !~ '^\d{12}$' THEN
        RAISE EXCEPTION 'UTR must be a valid 12-digit numeric reference number';
    END IF;

    IF v_clean_proof IS NOT NULL AND v_clean_proof NOT LIKE (v_uid::text || '/' || p_payment_id::text || '/%') THEN
        RAISE EXCEPTION 'Invalid payment proof storage path (must be under your payment folder)';
    END IF;

    IF v_clean_utr IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.payments
        WHERE UPPER(TRIM(utr)) = v_clean_utr
          AND id <> p_payment_id
    ) THEN
        RAISE EXCEPTION 'This UTR number has already been used on another payment';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.payments
        WHERE batch_id = v_payment.batch_id
          AND student_id = v_uid
          AND id <> p_payment_id
          AND status::text IN ('pending_review', 'pending')
    ) THEN
        RAISE EXCEPTION 'Another payment for this batch is already under review';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_payment.batch_id;

    PERFORM set_config('app.payment_audit_action', 'submit_proof', true);
    PERFORM set_config('app.payment_audit_notes', COALESCE('Batch UTR: ' || v_clean_utr, 'Batch screenshot submitted'), true);

    UPDATE public.payments
    SET status = 'pending_review'::public.payment_status,
        utr = v_clean_utr,
        transaction_reference = COALESCE(v_clean_utr, v_payment.reference_code),
        proof_path = v_clean_proof,
        payment_proof_url = v_clean_proof,
        updated_at = v_ts
    WHERE id = p_payment_id
      AND student_id = v_uid
      AND status::text = 'awaiting_proof'
    RETURNING * INTO v_payment;

    IF v_payment.id IS NULL THEN
        RAISE EXCEPTION 'Could not transition batch payment to pending_review';
    END IF;

    UPDATE public.batch_enrollments
    SET payment_id = v_payment.id,
        updated_at = v_ts
    WHERE batch_id = v_payment.batch_id
      AND student_id = v_uid;

    SELECT full_name INTO v_student FROM public.profiles WHERE id = v_uid;

    v_amount_label := TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM TO_CHAR(v_payment.amount, 'FM999999990.00')));
    IF v_amount_label = '' THEN v_amount_label := '0'; END IF;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
        v_uid,
        'Batch payment submitted, verification in progress',
        'Payment submitted (Ref: ' || COALESCE(v_payment.reference_code, 'N/A') || ') for batch "' || COALESCE(v_batch.name, 'Batch') || '" (₹' || v_amount_label || '). Under review.',
        'info'::public.notification_type,
        '/student/batches/' || v_payment.batch_id::text
    );

    v_msg := COALESCE(v_student.full_name, 'A student') || ' paid ₹' || v_amount_label || ' for batch "' || COALESCE(v_batch.name, 'Paid Batch') || '" (Ref: ' || COALESCE(v_payment.reference_code, 'N/A') || ')';

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    SELECT DISTINCT recipient_id,
        'Batch Payment Pending Review',
        v_msg,
        'info'::public.notification_type,
        '/admin/paid-enrollments?tab=batch&payment=' || v_payment.id::text
    FROM (
        SELECT p.id AS recipient_id
        FROM public.profiles p
        WHERE p.role IN ('master_admin'::public.user_role, 'super_admin'::public.user_role)
        UNION
        SELECT ca.admin_id AS recipient_id
        FROM public.course_admins ca
        WHERE ca.course_id = v_batch.course_id
    ) admin_recipients;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    SELECT DISTINCT ci.instructor_id,
        'Paid Batch Payment Submitted',
        v_msg,
        'info'::public.notification_type,
        '/instructor/paid-enrollments?tab=batch&payment=' || v_payment.id::text
    FROM public.course_instructors ci
    WHERE ci.course_id = v_batch.course_id;

    RETURN v_payment;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_submit_payment_proof(UUID, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_submit_payment_proof(UUID, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.confirm_batch_payment(
    p_payment_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_payment public.payments%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_enr public.batch_enrollments%ROWTYPE;
    v_used INT;
    v_holds_valid_seat BOOLEAN := FALSE;
    v_result_status TEXT;
    v_student_name TEXT;
BEGIN
    SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id FOR UPDATE;
    IF v_payment.id IS NULL OR v_payment.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch payment not found';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_payment.batch_id FOR UPDATE;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        auth.uid() IS NULL
        OR public.has_permission('enrollments.approve')
    ) THEN
        RAISE EXCEPTION 'Forbidden: Missing enrollments.approve permission';
    END IF;

    IF NOT (
        auth.uid() IS NULL
        OR public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden: Outside batch course scope';
    END IF;

    SELECT * INTO v_enr
    FROM public.batch_enrollments
    WHERE batch_id = v_batch.id AND student_id = v_payment.student_id
    FOR UPDATE;

    IF v_enr.id IS NOT NULL AND v_enr.status = 'confirmed' THEN
        RETURN 'confirmed';
    END IF;

    v_holds_valid_seat := (
        v_enr.id IS NOT NULL
        AND v_enr.status = 'reserved'
        AND (v_enr.reserved_until IS NULL OR v_enr.reserved_until > v_ts)
    );
    v_used := public.batch_seats_used(v_batch.id, v_ts);

    IF v_holds_valid_seat OR (v_used < v_batch.seats_total) THEN
        v_result_status := 'confirmed';
        IF v_enr.id IS NULL THEN
            INSERT INTO public.batch_enrollments (
                batch_id, student_id, status, reserved_until, payment_id, joined_at, created_at, updated_at
            )
            VALUES (
                v_batch.id, v_payment.student_id, 'confirmed', NULL, p_payment_id, v_ts, v_ts, v_ts
            );
        ELSE
            UPDATE public.batch_enrollments
            SET status = 'confirmed',
                reserved_until = NULL,
                payment_id = p_payment_id,
                joined_at = COALESCE(joined_at, v_ts),
                cancelled_at = NULL,
                cancel_reason = NULL,
                updated_at = v_ts
            WHERE id = v_enr.id;
        END IF;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_payment.student_id,
            'Batch Enrollment Confirmed',
            'Your payment (' || COALESCE(v_payment.reference_code, 'verified') || ') for batch "' || v_batch.name || '" has been verified and confirmed.',
            'success'::public.notification_type,
            '/student/batches/' || v_batch.id::text
        );
    ELSE
        -- Hold already expired and seats are now full -> place on waitlist and flag admin
        v_result_status := 'waitlisted';
        IF v_enr.id IS NULL THEN
            INSERT INTO public.batch_enrollments (
                batch_id, student_id, status, reserved_until, payment_id, created_at, updated_at
            )
            VALUES (
                v_batch.id, v_payment.student_id, 'waitlisted', NULL, p_payment_id, v_ts, v_ts
            );
        ELSE
            UPDATE public.batch_enrollments
            SET status = 'waitlisted',
                reserved_until = NULL,
                payment_id = p_payment_id,
                created_at = v_ts,
                updated_at = v_ts
            WHERE id = v_enr.id;
        END IF;

        SELECT full_name INTO v_student_name FROM public.profiles WHERE id = v_payment.student_id;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_payment.student_id,
            'Payment Approved — Placed on Batch Waitlist',
            'Your payment (' || COALESCE(v_payment.reference_code, 'verified') || ') for batch "' || v_batch.name || '" was approved, but your hold expired while the batch filled up. You have been placed on the waitlist.',
            'warning'::public.notification_type,
            '/student/batches/' || v_batch.id::text
        );

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        SELECT DISTINCT recipient_id,
            'Action Needed: Paid Batch Full After Hold Expiry',
            COALESCE(v_student_name, 'Student') || ' payment (' || COALESCE(v_payment.reference_code, 'verified') || ') was approved after hold expiry while batch "' || v_batch.name || '" had no free seats; student moved to waitlist.',
            'warning'::public.notification_type,
            '/admin/paid-enrollments?tab=batch&payment=' || p_payment_id::text
        FROM (
            SELECT p.id AS recipient_id
            FROM public.profiles p
            WHERE p.role IN ('master_admin'::public.user_role, 'super_admin'::public.user_role)
            UNION
            SELECT ca.admin_id AS recipient_id
            FROM public.course_admins ca
            WHERE ca.course_id = v_batch.course_id
        ) admin_recipients;
    END IF;

    RETURN v_result_status;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_batch_payment(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_batch_payment(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_approve_payment(
    p_payment_id UUID,
    p_received_amount NUMERIC,
    p_notes TEXT DEFAULT NULL,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_payment public.payments%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_expected_paise BIGINT;
    v_received_paise BIGINT;
    v_clean_notes TEXT := NULLIF(LEFT(TRIM(COALESCE(p_notes, '')), 500), '');
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.has_permission('enrollments.approve') THEN
        RAISE EXCEPTION 'Forbidden: You do not have enrollments.approve permission';
    END IF;

    SELECT * INTO v_payment
    FROM public.payments
    WHERE id = p_payment_id
    FOR UPDATE;

    IF v_payment.id IS NULL OR v_payment.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch payment record not found';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_payment.batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden: You are not in scope to approve payments for this batch';
    END IF;

    IF p_received_amount IS NULL OR p_received_amount <= 0 THEN
        RAISE EXCEPTION 'Please enter the exact positive amount received in the bank statement';
    END IF;

    v_expected_paise := COALESCE(v_payment.expected_amount, ROUND(v_payment.amount * 100)::BIGINT);
    v_received_paise := ROUND(p_received_amount * 100)::BIGINT;

    IF v_payment.status::text = 'approved' THEN
        IF v_received_paise <> v_expected_paise THEN
            RAISE EXCEPTION 'Amount mismatch: bank statement amount (₹%) does not match expected amount (₹%).',
                TRIM(TO_CHAR(v_received_paise / 100.0, 'FM999999990.00')),
                TRIM(TO_CHAR(v_expected_paise / 100.0, 'FM999999990.00'));
        END IF;
        RETURN v_payment;
    END IF;

    IF v_payment.status::text NOT IN ('pending_review', 'pending') THEN
        RAISE EXCEPTION 'Batch payment must be pending_review before approval (current: %)', v_payment.status::text;
    END IF;

    IF v_received_paise <> v_expected_paise THEN
        RAISE EXCEPTION 'Amount mismatch: bank statement amount (₹%) does not match expected amount (₹%). Do not approve — use Reject / Request correction instead.',
            TRIM(TO_CHAR(v_received_paise / 100.0, 'FM999999990.00')),
            TRIM(TO_CHAR(v_expected_paise / 100.0, 'FM999999990.00'));
    END IF;

    PERFORM set_config('app.payment_audit_action', 'approve', true);
    PERFORM set_config('app.payment_audit_notes', COALESCE(v_clean_notes, 'Batch payment approved after bank statement verification'), true);

    UPDATE public.payments
    SET status = 'approved'::public.payment_status,
        received_amount = v_received_paise,
        approved_by = v_uid,
        approved_at = v_ts,
        verified_by = v_uid,
        verified_at = v_ts,
        admin_notes = COALESCE(v_clean_notes, admin_notes),
        rejection_reason = NULL,
        updated_at = v_ts
    WHERE id = p_payment_id
      AND status::text IN ('pending_review', 'pending')
    RETURNING * INTO v_payment;

    PERFORM public.confirm_batch_payment(p_payment_id, v_ts);

    RETURN v_payment;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_approve_payment(UUID, NUMERIC, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_approve_payment(UUID, NUMERIC, TEXT, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_reject_payment(
    p_payment_id UUID,
    p_reason TEXT,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_payment public.payments%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_clean_reason TEXT := LEFT(TRIM(COALESCE(p_reason, '')), 500);
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.has_permission('enrollments.approve') THEN
        RAISE EXCEPTION 'Forbidden: You do not have enrollments.approve permission';
    END IF;

    IF v_clean_reason = '' THEN
        RAISE EXCEPTION 'A rejection reason is required';
    END IF;

    SELECT * INTO v_payment
    FROM public.payments
    WHERE id = p_payment_id
    FOR UPDATE;

    IF v_payment.id IS NULL OR v_payment.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch payment record not found';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_payment.batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Forbidden: You are not assigned to this batch''s course';
    END IF;

    IF v_payment.status::text NOT IN ('pending_review', 'pending') THEN
        RAISE EXCEPTION 'Only pending_review batch payments can be rejected (current: %)', v_payment.status::text;
    END IF;

    PERFORM set_config('app.payment_audit_action', 'reject', true);
    PERFORM set_config('app.payment_audit_notes', v_clean_reason, true);

    UPDATE public.payments
    SET status = 'rejected'::public.payment_status,
        rejection_reason = v_clean_reason,
        admin_notes = v_clean_reason,
        verified_by = v_uid,
        verified_at = v_ts,
        updated_at = v_ts
    WHERE id = p_payment_id
      AND status::text IN ('pending_review', 'pending')
    RETURNING * INTO v_payment;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
        v_payment.student_id,
        'Batch Payment Verification Rejected',
        'Your payment for batch "' || COALESCE(v_batch.name, 'Paid Batch') || '" was rejected: ' || v_clean_reason || '. Please submit a new valid payment before your hold expires.',
        'warning'::public.notification_type,
        '/student/batches/' || v_payment.batch_id::text || '/pay'
    );

    RETURN v_payment;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_reject_payment(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_reject_payment(UUID, TEXT, TIMESTAMPTZ) TO authenticated;

-- 7. Batch Certificate Eligibility & Policy Update (Decision #1)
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
        LEFT JOIN public.attendance a
            ON a.live_session_id = bi.ref_id
           AND a.student_id = p_student_id
        LEFT JOIN public.batch_credit_ledger l
            ON l.batch_item_id = bi.id
           AND l.student_id = p_student_id
        WHERE bi.batch_id = p_batch_id
          AND bi.kind = 'live_class';

        IF v_live_total > 0 THEN
            v_attendance_pct := v_live_points / v_live_total;
            IF v_attendance_pct < v_batch.min_attendance_percent THEN
                RETURN FALSE;
            END IF;
        END IF;
    END IF;

    RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_is_certificate_eligible(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_is_certificate_eligible(UUID, UUID) TO authenticated;

-- Replace 000031 restrictive insert policy on certificates so batch certificates use batch_is_certificate_eligible
DROP POLICY IF EXISTS "Certificates insert requires eligibility or force issue" ON public.certificates;
CREATE POLICY "Certificates insert requires eligibility or force issue"
    ON public.certificates
    AS RESTRICTIVE
    FOR INSERT
    TO authenticated
    WITH CHECK (
        COALESCE(is_force_issued, FALSE) = TRUE
        OR COALESCE(status::TEXT, 'issued') <> 'issued'
        OR (
            batch_id IS NOT NULL
            AND public.batch_is_certificate_eligible(batch_id, student_id)
        )
        OR (
            batch_id IS NULL
            AND (course_id IS NULL OR public.is_certificate_eligible(course_id, student_id))
        )
    );

-- 8. Batch Time-Aware Attendance, Assignment & Exam RPCs (Decision #3)
CREATE OR REPLACE FUNCTION public.batch_log_join(
    p_live_session_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.attendance
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_ls public.live_sessions%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_item public.batch_items%ROWTYPE;
    v_existing public.attendance%ROWTYPE;
    v_result public.attendance%ROWTYPE;
    v_late_cutoff TIMESTAMPTZ;
    v_effective_join TIMESTAMPTZ;
    v_status_text TEXT := 'absent';
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_ls FROM public.live_sessions WHERE id = p_live_session_id;
    IF v_ls.id IS NULL OR v_ls.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch live session not found';
    END IF;

    IF NOT public.is_batch_member(v_ls.batch_id, v_uid) THEN
        RAISE EXCEPTION 'Access denied: Confirmed batch membership required';
    END IF;

    IF v_ls.ended_at IS NOT NULL THEN
        RAISE EXCEPTION 'This live session has already ended';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_ls.batch_id;
    SELECT * INTO v_item
    FROM public.batch_items
    WHERE batch_id = v_ls.batch_id
      AND kind = 'live_class'
      AND ref_id = p_live_session_id
    LIMIT 1;

    IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'Schedule item not found for this batch live class';
    END IF;

    IF v_ts < (v_item.opens_at - INTERVAL '10 minutes') THEN
        RAISE EXCEPTION 'Meeting has not opened yet (opens 10 minutes before start)';
    END IF;

    IF v_item.closes_at IS NOT NULL AND v_ts > v_item.closes_at THEN
        RAISE EXCEPTION 'Meeting window has closed';
    END IF;

    SELECT * INTO v_existing
    FROM public.attendance
    WHERE live_session_id = p_live_session_id AND student_id = v_uid
    FOR UPDATE;

    v_effective_join := COALESCE(v_existing.joined_at, v_ts);
    v_late_cutoff := v_item.opens_at + make_interval(mins => GREATEST(0, COALESCE(v_batch.late_after_minutes, 10)));

    IF v_existing.id IS NOT NULL AND v_existing.status::text IN ('present', 'late', 'excused') THEN
        UPDATE public.attendance
        SET joined_at = COALESCE(joined_at, v_ts)
        WHERE id = v_existing.id
        RETURNING * INTO v_result;
        RETURN v_result;
    END IF;

    IF NOT COALESCE(v_ls.require_check_in_code, TRUE) THEN
        IF v_effective_join > v_late_cutoff THEN
            v_status_text := 'late';
        ELSE
            v_status_text := 'present';
        END IF;

        INSERT INTO public.attendance (
            live_session_id, student_id, status, method, joined_at, checked_in_at, marked_at, remarks
        )
        VALUES (
            p_live_session_id, v_uid, v_status_text::public.attendance_status, 'join_click', v_effective_join, v_ts, v_ts,
            CASE WHEN v_status_text = 'late' THEN 'Joined after batch late threshold' ELSE 'Auto-verified via join link' END
        )
        ON CONFLICT (live_session_id, student_id) DO UPDATE
        SET status = EXCLUDED.status,
            method = EXCLUDED.method,
            joined_at = COALESCE(attendance.joined_at, EXCLUDED.joined_at),
            checked_in_at = COALESCE(attendance.checked_in_at, EXCLUDED.checked_in_at),
            marked_at = v_ts,
            remarks = EXCLUDED.remarks
        RETURNING * INTO v_result;
    ELSE
        INSERT INTO public.attendance (
            live_session_id, student_id, status, method, joined_at, marked_at, remarks
        )
        VALUES (
            p_live_session_id, v_uid, 'absent'::public.attendance_status, 'join_click', v_effective_join, v_ts, 'Joined meeting; awaiting check-in code'
        )
        ON CONFLICT (live_session_id, student_id) DO UPDATE
        SET joined_at = COALESCE(attendance.joined_at, EXCLUDED.joined_at),
            marked_at = v_ts
        RETURNING * INTO v_result;
    END IF;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_log_join(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_log_join(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_submit_check_in(
    p_live_session_id UUID,
    p_code TEXT,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.attendance
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_clean_code TEXT := TRIM(COALESCE(p_code, ''));
    v_ls public.live_sessions%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_item public.batch_items%ROWTYPE;
    v_existing public.attendance%ROWTYPE;
    v_result public.attendance%ROWTYPE;
    v_effective_join TIMESTAMPTZ;
    v_late_cutoff TIMESTAMPTZ;
    v_status_text TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_ls FROM public.live_sessions WHERE id = p_live_session_id;
    IF v_ls.id IS NULL OR v_ls.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch live session not found';
    END IF;

    IF NOT public.is_batch_member(v_ls.batch_id, v_uid) THEN
        RAISE EXCEPTION 'Access denied: Confirmed batch membership required';
    END IF;

    IF v_ls.ended_at IS NOT NULL THEN
        RAISE EXCEPTION 'This live session has already ended';
    END IF;

    IF v_ls.check_in_code IS NULL OR TRIM(v_ls.check_in_code) <> v_clean_code THEN
        RAISE EXCEPTION 'Invalid check-in code';
    END IF;

    IF v_ls.code_expires_at IS NOT NULL AND v_ls.code_expires_at < v_ts THEN
        RAISE EXCEPTION 'Check-in code has expired';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_ls.batch_id;
    SELECT * INTO v_item
    FROM public.batch_items
    WHERE batch_id = v_ls.batch_id
      AND kind = 'live_class'
      AND ref_id = p_live_session_id
    LIMIT 1;

    IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'Schedule item not found for this batch live class';
    END IF;

    SELECT * INTO v_existing
    FROM public.attendance
    WHERE live_session_id = p_live_session_id AND student_id = v_uid
    FOR UPDATE;

    IF v_existing.id IS NOT NULL AND v_existing.status::text IN ('present', 'excused') AND v_existing.method = 'manual' THEN
        RETURN v_existing;
    END IF;

    v_effective_join := COALESCE(v_existing.joined_at, v_ts);
    v_late_cutoff := v_item.opens_at + make_interval(mins => GREATEST(0, COALESCE(v_batch.late_after_minutes, 10)));

    IF v_effective_join > v_late_cutoff THEN
        v_status_text := 'late';
    ELSE
        v_status_text := 'present';
    END IF;

    INSERT INTO public.attendance (
        live_session_id, student_id, status, method, joined_at, checked_in_at, marked_at, remarks
    )
    VALUES (
        p_live_session_id, v_uid, v_status_text::public.attendance_status, 'code', v_effective_join, v_ts, v_ts,
        CASE WHEN v_status_text = 'late' THEN 'Verified after batch late threshold' ELSE 'Verified via 6-digit check-in code' END
    )
    ON CONFLICT (live_session_id, student_id) DO UPDATE
    SET status = EXCLUDED.status,
        method = EXCLUDED.method,
        joined_at = COALESCE(attendance.joined_at, EXCLUDED.joined_at),
        checked_in_at = v_ts,
        marked_at = v_ts,
        remarks = EXCLUDED.remarks
    RETURNING * INTO v_result;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_submit_check_in(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_submit_check_in(UUID, TEXT, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_end_live_session(
    p_live_session_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS SETOF public.live_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_ls public.live_sessions%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_local_date DATE;
    v_local_time TIME;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_ls FROM public.live_sessions WHERE id = p_live_session_id;
    IF v_ls.id IS NULL OR v_ls.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch live session not found';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_ls.batch_id;

    IF NOT (
        public.is_super_admin()
        OR (public.is_assigned_admin(v_batch.course_id) AND public.has_permission('manage_live_sessions'))
        OR public.is_assigned_instructor(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Not authorized to end this batch live session';
    END IF;

    v_local_date := (v_ts AT TIME ZONE v_batch.timezone)::DATE;
    v_local_time := (v_ts AT TIME ZONE v_batch.timezone)::TIME;

    UPDATE public.live_sessions
    SET ended_at = COALESCE(ended_at, v_ts),
        end_time = CASE WHEN scheduled_date = v_local_date AND v_local_time < end_time THEN v_local_time ELSE end_time END,
        code_expires_at = LEAST(COALESCE(code_expires_at, v_ts), v_ts)
    WHERE id = p_live_session_id;

    UPDATE public.batch_items
    SET closes_at = LEAST(COALESCE(closes_at, v_ts), v_ts),
        updated_at = v_ts
    WHERE batch_id = v_ls.batch_id
      AND kind = 'live_class'
      AND ref_id = p_live_session_id;

    RETURN QUERY SELECT * FROM public.live_sessions WHERE id = p_live_session_id;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_end_live_session(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_end_live_session(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_submit_assignment(
    p_assignment_id UUID,
    p_submission_text TEXT DEFAULT NULL,
    p_file_url TEXT DEFAULT NULL,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.assignment_submissions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_asg public.assignments%ROWTYPE;
    v_batch public.batches%ROWTYPE;
    v_item public.batch_items%ROWTYPE;
    v_cutoff TIMESTAMPTZ;
    v_status_text TEXT := 'submitted';
    v_sub public.assignment_submissions%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_asg FROM public.assignments WHERE id = p_assignment_id;
    IF v_asg.id IS NULL OR v_asg.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch assignment not found';
    END IF;

    IF NOT public.is_batch_member(v_asg.batch_id, v_uid) THEN
        RAISE EXCEPTION 'Access denied: Confirmed batch membership required';
    END IF;

    IF NULLIF(TRIM(COALESCE(p_submission_text, '')), '') IS NULL
       AND NULLIF(TRIM(COALESCE(p_file_url, '')), '') IS NULL THEN
        RAISE EXCEPTION 'Submission text or file attachment is required';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_asg.batch_id;
    SELECT * INTO v_item
    FROM public.batch_items
    WHERE batch_id = v_asg.batch_id
      AND kind = 'assignment'
      AND ref_id = p_assignment_id
    LIMIT 1;

    IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'Batch schedule item missing for this assignment';
    END IF;

    IF v_ts < v_item.opens_at THEN
        RAISE EXCEPTION 'Assignment is not open yet';
    END IF;

    IF v_item.closes_at IS NOT NULL THEN
        v_cutoff := v_item.closes_at + make_interval(days => GREATEST(0, COALESCE(v_batch.late_cutoff_days, 0)));
        IF v_ts > v_cutoff THEN
            RAISE EXCEPTION 'ASSIGNMENT_WINDOW_CLOSED';
        ELSIF v_ts > v_item.closes_at THEN
            v_status_text := 'late';
        END IF;
    END IF;

    INSERT INTO public.assignment_submissions (
        assignment_id, student_id, submission_text, file_url, status, submitted_at
    )
    VALUES (
        p_assignment_id, v_uid, NULLIF(TRIM(COALESCE(p_submission_text, '')), ''), NULLIF(TRIM(COALESCE(p_file_url, '')), ''),
        v_status_text::public.assignment_status, v_ts
    )
    ON CONFLICT (student_id, assignment_id) DO UPDATE
    SET submission_text = COALESCE(EXCLUDED.submission_text, assignment_submissions.submission_text),
        file_url = COALESCE(EXCLUDED.file_url, assignment_submissions.file_url),
        status = EXCLUDED.status,
        submitted_at = v_ts
    RETURNING * INTO v_sub;

    RETURN v_sub;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_submit_assignment(UUID, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_submit_assignment(UUID, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_start_exam(
    p_exam_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.exam_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_exam public.examinations%ROWTYPE;
    v_item public.batch_items%ROWTYPE;
    v_existing public.exam_attempts%ROWTYPE;
    v_total_marks INT := 0;
    v_attempt public.exam_attempts%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_exam FROM public.examinations WHERE id = p_exam_id;
    IF v_exam.id IS NULL OR v_exam.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch examination not found';
    END IF;

    IF NOT public.is_batch_member(v_exam.batch_id, v_uid) THEN
        RAISE EXCEPTION 'Access denied: Confirmed batch membership required';
    END IF;

    SELECT * INTO v_item
    FROM public.batch_items
    WHERE batch_id = v_exam.batch_id
      AND kind = 'exam'
      AND ref_id = p_exam_id
    LIMIT 1;

    IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'Batch schedule item missing for this exam';
    END IF;

    IF v_ts < v_item.opens_at THEN
        RAISE EXCEPTION 'Examination has not opened yet';
    END IF;

    IF v_item.closes_at IS NOT NULL AND v_ts > v_item.closes_at THEN
        RAISE EXCEPTION 'Examination window has closed';
    END IF;

    SELECT * INTO v_existing
    FROM public.exam_attempts
    WHERE exam_id = p_exam_id AND student_id = v_uid
    FOR UPDATE;

    IF v_existing.id IS NOT NULL THEN
        RETURN v_existing;
    END IF;

    SELECT COALESCE(SUM(marks), v_exam.total_marks, 0) INTO v_total_marks
    FROM public.exam_questions
    WHERE exam_id = p_exam_id;

    INSERT INTO public.exam_attempts (
        exam_id, student_id, total_marks, started_at, status
    )
    VALUES (
        p_exam_id, v_uid, GREATEST(COALESCE(v_total_marks, 0), COALESCE(v_exam.total_marks, 0)), v_ts, 'in_progress'::public.exam_status
    )
    RETURNING * INTO v_attempt;

    RETURN v_attempt;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_start_exam(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_start_exam(UUID, TIMESTAMPTZ) TO authenticated;

CREATE OR REPLACE FUNCTION public.batch_submit_exam(
    p_attempt_id UUID,
    p_answers JSONB DEFAULT '[]'::jsonb,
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
    v_attempt public.exam_attempts%ROWTYPE;
    v_exam public.examinations%ROWTYPE;
    v_item public.batch_items%ROWTYPE;
    v_deadline TIMESTAMPTZ;
    v_total_marks INT := 0;
    v_score INT := 0;
    v_percentage NUMERIC(5, 2) := 0.00;
    v_passed BOOLEAN := FALSE;
    v_item_ans JSONB;
    v_q_id UUID;
    v_sel_idx INT;
    v_sel_indices INT[];
    v_correct_idx INT;
    v_correct_indices_json JSONB;
    v_correct_indices INT[];
    v_q_type TEXT;
    v_accepted_json JSONB;
    v_expected_text TEXT;
    v_answer_text TEXT;
    v_norm_student TEXT;
    v_marks INT;
    v_is_correct BOOLEAN;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_attempt
    FROM public.exam_attempts
    WHERE id = p_attempt_id
    FOR UPDATE;

    IF v_attempt.id IS NULL THEN
        RAISE EXCEPTION 'Exam attempt not found';
    END IF;

    IF v_attempt.student_id <> v_uid THEN
        RAISE EXCEPTION 'Forbidden: Cannot submit another student''s exam attempt';
    END IF;

    SELECT * INTO v_exam FROM public.examinations WHERE id = v_attempt.exam_id;
    IF v_exam.id IS NULL OR v_exam.batch_id IS NULL THEN
        RAISE EXCEPTION 'Batch examination not found';
    END IF;

    IF NOT public.is_batch_member(v_exam.batch_id, v_uid) THEN
        RAISE EXCEPTION 'Access denied: Confirmed batch membership required';
    END IF;

    IF v_attempt.status::text IN ('submitted', 'evaluated') THEN
        RETURN jsonb_build_object(
            'attempt_id', v_attempt.id,
            'score', v_attempt.score,
            'total_marks', v_attempt.total_marks,
            'percentage', v_attempt.percentage,
            'is_passed', v_attempt.is_passed,
            'status', v_attempt.status::text
        );
    END IF;

    SELECT * INTO v_item
    FROM public.batch_items
    WHERE batch_id = v_exam.batch_id
      AND kind = 'exam'
      AND ref_id = v_exam.id
    LIMIT 1;

    IF v_item.id IS NULL THEN
        RAISE EXCEPTION 'Batch schedule item missing for this exam';
    END IF;

    v_deadline := COALESCE(v_item.closes_at, v_attempt.started_at + make_interval(mins => GREATEST(1, COALESCE(v_exam.duration_minutes, 60))));
    IF v_exam.duration_minutes IS NOT NULL THEN
        v_deadline := LEAST(v_deadline, v_attempt.started_at + make_interval(mins => v_exam.duration_minutes));
    END IF;

    -- 2-minute grace margin for network latency on active submit
    IF v_ts > (v_deadline + INTERVAL '2 minutes') THEN
        UPDATE public.exam_attempts
        SET status = 'timed_out'::public.exam_status,
            submitted_at = v_ts
        WHERE id = v_attempt.id;
        RAISE EXCEPTION 'EXAM_WINDOW_CLOSED';
    END IF;

    SELECT COALESCE(SUM(marks), 0) INTO v_total_marks
    FROM public.exam_questions
    WHERE exam_id = v_exam.id;

    DELETE FROM public.exam_answers WHERE attempt_id = v_attempt.id;

    IF jsonb_typeof(p_answers) = 'array' THEN
        FOR v_item_ans IN SELECT * FROM jsonb_array_elements(p_answers)
        LOOP
            v_q_id := (v_item_ans->>'question_id')::UUID;
            v_sel_idx := NULLIF(v_item_ans->>'selected_option_index', '')::INT;
            v_answer_text := v_item_ans->>'answer_text';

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
            FROM public.exam_questions
            WHERE id = v_q_id AND exam_id = v_exam.id;

            IF FOUND THEN
                v_is_correct := FALSE;
                IF v_q_type = 'checkboxes' THEN
                    SELECT COALESCE(ARRAY_AGG(DISTINCT val ORDER BY val), '{}'::INT[])
                    INTO v_sel_indices
                    FROM (
                        SELECT (elem.value)::INT AS val
                        FROM jsonb_array_elements_text(
                            CASE WHEN jsonb_typeof(v_item_ans->'selected_option_indices') = 'array'
                                 THEN v_item_ans->'selected_option_indices'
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
                            CASE WHEN jsonb_typeof(v_correct_indices_json) = 'array' AND jsonb_array_length(v_correct_indices_json) > 0
                                 THEN v_correct_indices_json
                                 ELSE jsonb_build_array(v_correct_idx)
                            END
                        ) AS elem(value)
                        WHERE elem.value ~ '^\d+$'
                    ) c;

                    v_is_correct := (COALESCE(array_length(v_correct_indices, 1), 0) > 0 AND v_sel_indices = v_correct_indices);
                    v_sel_idx := COALESCE(v_sel_idx, v_sel_indices[1]);
                ELSIF v_q_type = 'short_answer' THEN
                    v_norm_student := regexp_replace(btrim(lower(COALESCE(v_answer_text, ''))), '\s+', ' ', 'g');
                    IF v_norm_student <> '' THEN
                        IF jsonb_typeof(v_accepted_json) = 'array' AND jsonb_array_length(v_accepted_json) > 0 THEN
                            SELECT EXISTS (
                                SELECT 1 FROM jsonb_array_elements_text(v_accepted_json) AS acc(val)
                                WHERE regexp_replace(btrim(lower(acc.val)), '\s+', ' ', 'g') = v_norm_student
                                  AND regexp_replace(btrim(lower(acc.val)), '\s+', ' ', 'g') <> ''
                            ) INTO v_is_correct;
                        ELSIF COALESCE(btrim(v_expected_text), '') <> '' THEN
                            SELECT EXISTS (
                                SELECT 1 FROM regexp_split_to_table(v_expected_text, E'[\n,]+') AS acc(val)
                                WHERE regexp_replace(btrim(lower(acc.val)), '\s+', ' ', 'g') = v_norm_student
                                  AND regexp_replace(btrim(lower(acc.val)), '\s+', ' ', 'g') <> ''
                            ) INTO v_is_correct;
                        END IF;
                    END IF;
                    v_sel_idx := NULL;
                ELSE
                    v_is_correct := (v_sel_idx IS NOT NULL AND v_sel_idx = v_correct_idx);
                END IF;

                IF v_is_correct THEN
                    v_score := v_score + COALESCE(v_marks, 0);
                END IF;

                INSERT INTO public.exam_answers (
                    attempt_id, question_id, selected_option_index, is_correct, marks_awarded
                )
                VALUES (
                    v_attempt.id, v_q_id, v_sel_idx, v_is_correct, CASE WHEN v_is_correct THEN COALESCE(v_marks, 0) ELSE 0 END
                );
            END IF;
        END LOOP;
    END IF;

    IF v_total_marks > 0 THEN
        v_percentage := ROUND((v_score::NUMERIC / v_total_marks::NUMERIC) * 100, 2);
    ELSE
        v_total_marks := GREATEST(COALESCE(v_exam.total_marks, 0), 0);
        v_percentage := 0.00;
    END IF;

    v_passed := v_score >= COALESCE(v_exam.passing_marks, 0);

    UPDATE public.exam_attempts
    SET score = v_score,
        total_marks = v_total_marks,
        percentage = v_percentage,
        is_passed = v_passed,
        submitted_at = v_ts,
        status = 'evaluated'::public.exam_status
    WHERE id = v_attempt.id;

    RETURN jsonb_build_object(
        'attempt_id', v_attempt.id,
        'score', v_score,
        'total_marks', v_total_marks,
        'percentage', v_percentage,
        'is_passed', v_passed,
        'status', 'evaluated'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.batch_submit_exam(UUID, JSONB, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_submit_exam(UUID, JSONB, TIMESTAMPTZ) TO authenticated;
