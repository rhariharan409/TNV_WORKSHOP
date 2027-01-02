-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 3 — ADMIN MANAGEMENT & AUDIT)
-- Migration: 20240101000045_batch_learning_part3_admin_management.sql
-- Additive-only:
--   1. Extends batches.status CHECK to allow 'archived' + schedule/credit metadata cols
--   2. Adds refund_followup_needed flags on batch_enrollments & payments
--   3. Adds activity_logs audit helper & SECURITY DEFINER admin batch RPCs
--      (upsert, close enrollment, duplicate with date shift, cancel + refund flag +
--      student notification, archive, empty-only delete, update seats, applicants list,
--      approve/reject/remove applicant, add student with capacity override audit)
-- ==============================================================================

-- 1. Extend batches table constraints and metadata columns (additive)
DO $$
BEGIN
    ALTER TABLE public.batches DROP CONSTRAINT IF EXISTS batches_status_check;
    ALTER TABLE public.batches
        ADD CONSTRAINT batches_status_check
        CHECK (status IN ('draft', 'open', 'running', 'completed', 'cancelled', 'archived'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END
$$;

ALTER TABLE public.batches
    ADD COLUMN IF NOT EXISTS class_days TEXT[] NOT NULL DEFAULT ARRAY['Mon', 'Wed', 'Fri']::TEXT[],
    ADD COLUMN IF NOT EXISTS class_start_time TEXT NOT NULL DEFAULT '18:00',
    ADD COLUMN IF NOT EXISTS class_end_time TEXT NOT NULL DEFAULT '19:30',
    ADD COLUMN IF NOT EXISTS default_live_credits NUMERIC(10, 2) NOT NULL DEFAULT 2 CHECK (default_live_credits >= 0),
    ADD COLUMN IF NOT EXISTS default_assignment_credits NUMERIC(10, 2) NOT NULL DEFAULT 5 CHECK (default_assignment_credits >= 0),
    ADD COLUMN IF NOT EXISTS default_exam_credits NUMERIC(10, 2) NOT NULL DEFAULT 20 CHECK (default_exam_credits >= 0),
    ADD COLUMN IF NOT EXISTS release_certificates_after_finalize BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancel_reason TEXT;

ALTER TABLE public.batch_enrollments
    ADD COLUMN IF NOT EXISTS refund_followup_needed BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS refund_followup_needed BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Shared internal activity_logs writer (SECURITY DEFINER, search_path pinned)
CREATE OR REPLACE FUNCTION public._log_batch_activity(
    p_actor_id UUID,
    p_action TEXT,
    p_entity_type TEXT,
    p_entity_id UUID,
    p_details JSONB DEFAULT '{}'::jsonb
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.activity_logs (user_id, action, entity_type, entity_id, details)
    VALUES (
        p_actor_id,
        p_action,
        p_entity_type,
        p_entity_id,
        COALESCE(p_details, '{}'::jsonb)
    );
EXCEPTION WHEN OTHERS THEN
    -- Never fail primary transaction if log formatting hits an unexpected constraint
    RAISE WARNING 'Batch activity log warning: %', SQLERRM;
END;
$$;

-- 3. Staff list batches with real-time seats_used & enrollment counts
CREATE OR REPLACE FUNCTION public.admin_get_batches_with_stats(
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
    v_rows JSONB;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.has_permission('batches.view')
        OR public.has_permission('batches.manage')
        OR public.is_admin()
    ) THEN
        RAISE EXCEPTION 'Forbidden: Batch staff access required';
    END IF;

    SELECT COALESCE(jsonb_agg(item ORDER BY (item->>'starts_on') ASC), '[]'::jsonb)
    INTO v_rows
    FROM (
        SELECT jsonb_build_object(
            'id', b.id,
            'course_id', b.course_id,
            'name', b.name,
            'status', b.status,
            'seats_total', b.seats_total,
            'seats_used', public.batch_seats_used(b.id, v_ts),
            'confirmed_count', (
                SELECT COUNT(*)::int FROM public.batch_enrollments be
                WHERE be.batch_id = b.id AND be.status IN ('confirmed', 'completed')
            ),
            'reserved_count', (
                SELECT COUNT(*)::int FROM public.batch_enrollments be
                WHERE be.batch_id = b.id AND be.status = 'reserved'
                  AND (be.reserved_until IS NULL OR be.reserved_until > v_ts OR be.payment_id IS NOT NULL)
            ),
            'waitlisted_count', (
                SELECT COUNT(*)::int FROM public.batch_enrollments be
                WHERE be.batch_id = b.id AND be.status = 'waitlisted'
            ),
            'total_enrollments', (
                SELECT COUNT(*)::int FROM public.batch_enrollments be
                WHERE be.batch_id = b.id
            ),
            'item_count', (
                SELECT COUNT(*)::int FROM public.batch_items bi
                WHERE bi.batch_id = b.id
            ),
            'enrollment_opens_at', b.enrollment_opens_at,
            'enrollment_closes_at', b.enrollment_closes_at,
            'starts_on', b.starts_on,
            'ends_on', b.ends_on,
            'timezone', b.timezone,
            'mode', b.mode,
            'venue', b.venue,
            'meeting_link', b.meeting_link,
            'is_paid', b.is_paid,
            'price', b.price,
            'waitlist_enabled', b.waitlist_enabled,
            'seat_hold_hours', b.seat_hold_hours,
            'requires_approval', b.requires_approval,
            'late_after_minutes', b.late_after_minutes,
            'late_penalty_percent_per_day', b.late_penalty_percent_per_day,
            'late_cutoff_days', b.late_cutoff_days,
            'pass_credits', b.pass_credits,
            'min_attendance_percent', b.min_attendance_percent,
            'class_days', b.class_days,
            'class_start_time', b.class_start_time,
            'class_end_time', b.class_end_time,
            'default_live_credits', b.default_live_credits,
            'default_assignment_credits', b.default_assignment_credits,
            'default_exam_credits', b.default_exam_credits,
            'release_certificates_after_finalize', b.release_certificates_after_finalize,
            'results_published_at', b.results_published_at,
            'finalized_at', b.finalized_at,
            'archived_at', b.archived_at,
            'cancel_reason', b.cancel_reason,
            'created_at', b.created_at,
            'course', jsonb_build_object(
                'id', c.id,
                'title', c.title,
                'slug', c.slug,
                'instructor_name', c.instructor_name,
                'delivery_mode', c.delivery_mode,
                'is_published', c.is_published
            )
        ) AS item
        FROM public.batches b
        JOIN public.courses c ON c.id = b.course_id
        WHERE public.is_super_admin()
           OR public.is_assigned_admin(b.course_id)
           OR public.is_assigned_instructor(b.course_id)
           OR b.created_by = v_uid
    ) sub;

    RETURN v_rows;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_batches_with_stats(TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_batches_with_stats(TIMESTAMPTZ) TO authenticated;

-- 4. Admin create/update batch (plus scheduled batch_items & activity_logs)
CREATE OR REPLACE FUNCTION public.admin_upsert_batch(
    p_payload JSONB,
    p_items JSONB DEFAULT NULL
)
RETURNS public.batches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_batch_id UUID := NULLIF(p_payload->>'id', '')::uuid;
    v_course_id UUID := NULLIF(p_payload->>'course_id', '')::uuid;
    v_row public.batches%ROWTYPE;
    v_is_new BOOLEAN := FALSE;
    v_class_days TEXT[];
    v_item JSONB;
    v_idx INT := 0;
    v_kind TEXT;
    v_ref_id UUID;
    v_title TEXT;
    v_opens TIMESTAMPTZ;
    v_closes TIMESTAMPTZ;
    v_credits NUMERIC;
    v_mandatory BOOLEAN;
    v_batch_tz TEXT;
    v_mode TEXT;
    v_meeting_link TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF v_course_id IS NULL THEN
        RAISE EXCEPTION 'course_id is required';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_course_id))
        OR (public.has_permission('manage_courses') AND public.is_assigned_admin(v_course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Course admin permissions required to manage batches';
    END IF;

    IF jsonb_typeof(p_payload->'class_days') = 'array' THEN
        SELECT COALESCE(array_agg(val::text), ARRAY['Mon','Wed','Fri']::TEXT[])
        INTO v_class_days
        FROM jsonb_array_elements_text(p_payload->'class_days') AS val;
    ELSE
        v_class_days := ARRAY['Mon','Wed','Fri']::TEXT[];
    END IF;

    IF v_batch_id IS NULL THEN
        SELECT id INTO v_batch_id
        FROM public.batches
        WHERE course_id = v_course_id AND status <> 'archived'
        ORDER BY created_at DESC
        LIMIT 1;
    END IF;

    IF v_batch_id IS NULL THEN
        v_is_new := TRUE;
        INSERT INTO public.batches (
            course_id,
            name,
            status,
            seats_total,
            enrollment_opens_at,
            enrollment_closes_at,
            starts_on,
            ends_on,
            timezone,
            mode,
            venue,
            meeting_link,
            is_paid,
            price,
            waitlist_enabled,
            seat_hold_hours,
            requires_approval,
            late_after_minutes,
            late_penalty_percent_per_day,
            late_cutoff_days,
            pass_credits,
            min_attendance_percent,
            class_days,
            class_start_time,
            class_end_time,
            default_live_credits,
            default_assignment_credits,
            default_exam_credits,
            release_certificates_after_finalize,
            created_by
        ) VALUES (
            v_course_id,
            COALESCE(NULLIF(TRIM(p_payload->>'name'), ''), 'Cohort Batch 1'),
            COALESCE(NULLIF(TRIM(p_payload->>'status'), ''), 'draft'),
            GREATEST(1, COALESCE((p_payload->>'seats_total')::int, 40)),
            (p_payload->>'enrollment_opens_at')::timestamptz,
            (p_payload->>'enrollment_closes_at')::timestamptz,
            (p_payload->>'starts_on')::timestamptz,
            (p_payload->>'ends_on')::timestamptz,
            COALESCE(NULLIF(TRIM(p_payload->>'timezone'), ''), 'Asia/Kolkata'),
            COALESCE(NULLIF(TRIM(p_payload->>'mode'), ''), 'online'),
            NULLIF(TRIM(p_payload->>'venue'), ''),
            NULLIF(TRIM(p_payload->>'meeting_link'), ''),
            COALESCE((p_payload->>'is_paid')::boolean, FALSE),
            GREATEST(0, COALESCE((p_payload->>'price')::numeric, 0)),
            COALESCE((p_payload->>'waitlist_enabled')::boolean, TRUE),
            GREATEST(1, COALESCE((p_payload->>'seat_hold_hours')::int, 48)),
            COALESCE((p_payload->>'requires_approval')::boolean, FALSE),
            GREATEST(0, COALESCE((p_payload->>'late_after_minutes')::int, 10)),
            LEAST(100, GREATEST(0, COALESCE((p_payload->>'late_penalty_percent_per_day')::numeric, 20))),
            GREATEST(0, COALESCE((p_payload->>'late_cutoff_days')::int, 3)),
            GREATEST(0, COALESCE((p_payload->>'pass_credits')::numeric, 0)),
            CASE WHEN p_payload->>'min_attendance_percent' IS NULL OR TRIM(p_payload->>'min_attendance_percent') = ''
                 THEN NULL ELSE LEAST(100, GREATEST(0, (p_payload->>'min_attendance_percent')::numeric)) END,
            v_class_days,
            COALESCE(NULLIF(TRIM(p_payload->>'class_start_time'), ''), '18:00'),
            COALESCE(NULLIF(TRIM(p_payload->>'class_end_time'), ''), '19:30'),
            GREATEST(0, COALESCE((p_payload->>'default_live_credits')::numeric, 2)),
            GREATEST(0, COALESCE((p_payload->>'default_assignment_credits')::numeric, 5)),
            GREATEST(0, COALESCE((p_payload->>'default_exam_credits')::numeric, 20)),
            COALESCE((p_payload->>'release_certificates_after_finalize')::boolean, TRUE),
            v_uid
        )
        RETURNING * INTO v_row;
    ELSE
        UPDATE public.batches
        SET name = COALESCE(NULLIF(TRIM(p_payload->>'name'), ''), name),
            status = COALESCE(NULLIF(TRIM(p_payload->>'status'), ''), status),
            seats_total = GREATEST(1, COALESCE((p_payload->>'seats_total')::int, seats_total)),
            enrollment_opens_at = COALESCE((p_payload->>'enrollment_opens_at')::timestamptz, enrollment_opens_at),
            enrollment_closes_at = COALESCE((p_payload->>'enrollment_closes_at')::timestamptz, enrollment_closes_at),
            starts_on = COALESCE((p_payload->>'starts_on')::timestamptz, starts_on),
            ends_on = COALESCE((p_payload->>'ends_on')::timestamptz, ends_on),
            timezone = COALESCE(NULLIF(TRIM(p_payload->>'timezone'), ''), timezone),
            mode = COALESCE(NULLIF(TRIM(p_payload->>'mode'), ''), mode),
            venue = CASE WHEN p_payload ? 'venue' THEN NULLIF(TRIM(p_payload->>'venue'), '') ELSE venue END,
            meeting_link = CASE WHEN p_payload ? 'meeting_link' THEN NULLIF(TRIM(p_payload->>'meeting_link'), '') ELSE meeting_link END,
            is_paid = COALESCE((p_payload->>'is_paid')::boolean, is_paid),
            price = CASE WHEN p_payload ? 'price' THEN GREATEST(0, COALESCE((p_payload->>'price')::numeric, 0)) ELSE price END,
            waitlist_enabled = COALESCE((p_payload->>'waitlist_enabled')::boolean, waitlist_enabled),
            seat_hold_hours = GREATEST(1, COALESCE((p_payload->>'seat_hold_hours')::int, seat_hold_hours)),
            requires_approval = COALESCE((p_payload->>'requires_approval')::boolean, requires_approval),
            late_after_minutes = GREATEST(0, COALESCE((p_payload->>'late_after_minutes')::int, late_after_minutes)),
            late_penalty_percent_per_day = LEAST(100, GREATEST(0, COALESCE((p_payload->>'late_penalty_percent_per_day')::numeric, late_penalty_percent_per_day))),
            late_cutoff_days = GREATEST(0, COALESCE((p_payload->>'late_cutoff_days')::int, late_cutoff_days)),
            pass_credits = GREATEST(0, COALESCE((p_payload->>'pass_credits')::numeric, pass_credits)),
            min_attendance_percent = CASE
                WHEN p_payload ? 'min_attendance_percent' AND (p_payload->>'min_attendance_percent' IS NULL OR TRIM(p_payload->>'min_attendance_percent') = '') THEN NULL
                WHEN p_payload ? 'min_attendance_percent' THEN LEAST(100, GREATEST(0, (p_payload->>'min_attendance_percent')::numeric))
                ELSE min_attendance_percent
            END,
            class_days = CASE WHEN p_payload ? 'class_days' THEN v_class_days ELSE class_days END,
            class_start_time = COALESCE(NULLIF(TRIM(p_payload->>'class_start_time'), ''), class_start_time),
            class_end_time = COALESCE(NULLIF(TRIM(p_payload->>'class_end_time'), ''), class_end_time),
            default_live_credits = GREATEST(0, COALESCE((p_payload->>'default_live_credits')::numeric, default_live_credits)),
            default_assignment_credits = GREATEST(0, COALESCE((p_payload->>'default_assignment_credits')::numeric, default_assignment_credits)),
            default_exam_credits = GREATEST(0, COALESCE((p_payload->>'default_exam_credits')::numeric, default_exam_credits)),
            release_certificates_after_finalize = COALESCE((p_payload->>'release_certificates_after_finalize')::boolean, release_certificates_after_finalize),
            updated_at = timezone('utc'::text, now())
        WHERE id = v_batch_id
        RETURNING * INTO v_row;
    END IF;

    v_batch_tz := v_row.timezone;
    v_mode := v_row.mode;
    v_meeting_link := v_row.meeting_link;

    -- Optional batch_items sync (create underlying live_sessions / assignments / link existing sessions or exams)
    IF p_items IS NOT NULL AND jsonb_typeof(p_items) = 'array' THEN
        DELETE FROM public.batch_items WHERE batch_id = v_row.id;

        FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
        LOOP
            v_idx := v_idx + 1;
            v_kind := COALESCE(v_item->>'kind', 'live_class');
            v_title := COALESCE(NULLIF(TRIM(v_item->>'title'), ''), 'Scheduled Item ' || v_idx);
            v_opens := (v_item->>'opens_at')::timestamptz;
            v_closes := NULLIF(v_item->>'closes_at', '')::timestamptz;
            v_credits := GREATEST(0, COALESCE((v_item->>'credits_max')::numeric, 0));
            v_mandatory := COALESCE((v_item->>'is_mandatory')::boolean, FALSE);
            v_ref_id := NULLIF(v_item->>'ref_id', '')::uuid;

            IF v_kind = 'live_class' THEN
                IF v_ref_id IS NULL THEN
                    v_ref_id := gen_random_uuid();
                    INSERT INTO public.live_sessions (
                        id, course_id, batch_id, title, scheduled_date, start_time, end_time, meeting_link, is_published
                    ) VALUES (
                        v_ref_id,
                        v_row.course_id,
                        v_row.id,
                        v_title,
                        (v_opens AT TIME ZONE v_batch_tz)::date,
                        TO_CHAR(v_opens AT TIME ZONE v_batch_tz, 'HH24:MI'),
                        TO_CHAR(COALESCE(v_closes, v_opens + INTERVAL '90 minutes') AT TIME ZONE v_batch_tz, 'HH24:MI'),
                        COALESCE(NULLIF(TRIM(v_meeting_link), ''), 'https://meet.google.com/new'),
                        TRUE
                    );
                ELSE
                    UPDATE public.live_sessions
                    SET batch_id = v_row.id,
                        scheduled_date = (v_opens AT TIME ZONE v_batch_tz)::date,
                        start_time = TO_CHAR(v_opens AT TIME ZONE v_batch_tz, 'HH24:MI'),
                        end_time = TO_CHAR(COALESCE(v_closes, v_opens + INTERVAL '90 minutes') AT TIME ZONE v_batch_tz, 'HH24:MI'),
                        meeting_link = COALESCE(NULLIF(TRIM(v_meeting_link), ''), meeting_link)
                    WHERE id = v_ref_id;
                END IF;
            ELSIF v_kind = 'assignment' THEN
                IF v_ref_id IS NULL THEN
                    v_ref_id := gen_random_uuid();
                    INSERT INTO public.assignments (
                        id, course_id, batch_id, title, description, due_date, is_published
                    ) VALUES (
                        v_ref_id,
                        v_row.course_id,
                        v_row.id,
                        v_title,
                        'Batch assignment task: ' || v_title,
                        COALESCE(v_closes, v_row.ends_on),
                        TRUE
                    );
                ELSE
                    UPDATE public.assignments SET batch_id = v_row.id WHERE id = v_ref_id;
                END IF;
            ELSIF v_kind = 'exam' THEN
                IF v_ref_id IS NULL THEN
                    SELECT id INTO v_ref_id
                    FROM public.examinations
                    WHERE course_id = v_row.course_id
                    ORDER BY created_at DESC
                    LIMIT 1;
                END IF;
                IF v_ref_id IS NULL THEN
                    v_ref_id := gen_random_uuid();
                    INSERT INTO public.examinations (
                        id, course_id, batch_id, title, duration_minutes, total_marks, passing_marks, start_time, end_time, is_published
                    ) VALUES (
                        v_ref_id,
                        v_row.course_id,
                        v_row.id,
                        v_title,
                        60,
                        100,
                        50,
                        v_opens,
                        COALESCE(v_closes, v_row.ends_on),
                        TRUE
                    );
                ELSE
                    UPDATE public.examinations
                    SET batch_id = v_row.id,
                        start_time = v_opens,
                        end_time = COALESCE(v_closes, v_row.ends_on)
                    WHERE id = v_ref_id;
                END IF;
            ELSIF v_kind = 'lesson' AND v_ref_id IS NULL THEN
                SELECT s.id INTO v_ref_id
                FROM public.sessions s
                JOIN public.modules m ON m.id = s.module_id
                WHERE m.course_id = v_row.course_id
                ORDER BY m.order_index ASC, s.order_index ASC
                LIMIT 1;
            END IF;

            IF v_ref_id IS NOT NULL THEN
                INSERT INTO public.batch_items (
                    batch_id, kind, ref_id, title, opens_at, closes_at, credits_max, is_mandatory, sort_order
                ) VALUES (
                    v_row.id, v_kind, v_ref_id, v_title, v_opens, v_closes, v_credits, v_mandatory, v_idx
                );
            END IF;
        END LOOP;
    END IF;

    PERFORM public._log_batch_activity(
        v_uid,
        CASE WHEN v_is_new THEN 'batch_created' ELSE 'batch_updated' END,
        'batch',
        v_row.id,
        jsonb_build_object(
            'course_id', v_row.course_id,
            'name', v_row.name,
            'status', v_row.status,
            'seats_total', v_row.seats_total
        )
    );

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_upsert_batch(JSONB, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_upsert_batch(JSONB, JSONB) TO authenticated;

-- 5. Close batch enrollment early
CREATE OR REPLACE FUNCTION public.admin_close_batch_enrollment(
    p_batch_id UUID,
    p_now TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS public.batches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_row public.batches%ROWTYPE;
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
    SET enrollment_closes_at = LEAST(enrollment_closes_at, v_ts),
        enrollment_opens_at = LEAST(enrollment_opens_at, LEAST(enrollment_closes_at, v_ts)),
        updated_at = v_ts
    WHERE id = p_batch_id
    RETURNING * INTO v_row;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_enrollment_closed',
        'batch',
        v_row.id,
        jsonb_build_object('batch_name', v_row.name, 'closed_at', v_ts)
    );

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_close_batch_enrollment(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_close_batch_enrollment(UUID, TIMESTAMPTZ) TO authenticated;

-- 6. Duplicate batch with date-shifted schedule items (starts as draft)
CREATE OR REPLACE FUNCTION public.admin_duplicate_batch(
    p_source_batch_id UUID,
    p_new_name TEXT,
    p_shift_days INT DEFAULT 7
)
RETURNS public.batches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_src public.batches%ROWTYPE;
    v_new public.batches%ROWTYPE;
    v_shift INTERVAL := make_interval(days => COALESCE(p_shift_days, 7));
    v_item RECORD;
    v_new_ref UUID;
    v_new_opens TIMESTAMPTZ;
    v_new_closes TIMESTAMPTZ;
BEGIN
    SELECT * INTO v_src FROM public.batches WHERE id = p_source_batch_id;
    IF v_src.id IS NULL THEN
        RAISE EXCEPTION 'Source batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.has_permission('batches.manage') AND public.is_assigned_admin(v_src.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    INSERT INTO public.batches (
        course_id, name, status, seats_total,
        enrollment_opens_at, enrollment_closes_at, starts_on, ends_on,
        timezone, mode, venue, meeting_link, is_paid, price,
        waitlist_enabled, seat_hold_hours, requires_approval,
        late_after_minutes, late_penalty_percent_per_day, late_cutoff_days,
        pass_credits, min_attendance_percent,
        class_days, class_start_time, class_end_time,
        default_live_credits, default_assignment_credits, default_exam_credits,
        release_certificates_after_finalize, created_by
    ) VALUES (
        v_src.course_id,
        COALESCE(NULLIF(TRIM(p_new_name), ''), v_src.name || ' (Copy)'),
        'draft',
        v_src.seats_total,
        v_src.enrollment_opens_at + v_shift,
        v_src.enrollment_closes_at + v_shift,
        v_src.starts_on + v_shift,
        v_src.ends_on + v_shift,
        v_src.timezone,
        v_src.mode,
        v_src.venue,
        v_src.meeting_link,
        v_src.is_paid,
        v_src.price,
        v_src.waitlist_enabled,
        v_src.seat_hold_hours,
        v_src.requires_approval,
        v_src.late_after_minutes,
        v_src.late_penalty_percent_per_day,
        v_src.late_cutoff_days,
        v_src.pass_credits,
        v_src.min_attendance_percent,
        v_src.class_days,
        v_src.class_start_time,
        v_src.class_end_time,
        v_src.default_live_credits,
        v_src.default_assignment_credits,
        v_src.default_exam_credits,
        v_src.release_certificates_after_finalize,
        v_uid
    )
    RETURNING * INTO v_new;

    FOR v_item IN
        SELECT * FROM public.batch_items WHERE batch_id = v_src.id ORDER BY sort_order ASC, opens_at ASC
    LOOP
        v_new_opens := v_item.opens_at + v_shift;
        v_new_closes := CASE WHEN v_item.closes_at IS NOT NULL THEN v_item.closes_at + v_shift ELSE NULL END;
        v_new_ref := v_item.ref_id;

        IF v_item.kind = 'live_class' THEN
            v_new_ref := gen_random_uuid();
            INSERT INTO public.live_sessions (
                id, course_id, batch_id, title, scheduled_date, start_time, end_time, meeting_link, is_published
            )
            SELECT
                v_new_ref, course_id, v_new.id, title,
                (v_new_opens AT TIME ZONE v_new.timezone)::date,
                TO_CHAR(v_new_opens AT TIME ZONE v_new.timezone, 'HH24:MI'),
                TO_CHAR(COALESCE(v_new_closes, v_new_opens + INTERVAL '90 minutes') AT TIME ZONE v_new.timezone, 'HH24:MI'),
                meeting_link, TRUE
            FROM public.live_sessions WHERE id = v_item.ref_id;
        ELSIF v_item.kind = 'assignment' THEN
            v_new_ref := gen_random_uuid();
            INSERT INTO public.assignments (
                id, course_id, batch_id, title, description, max_marks, due_date, is_published
            )
            SELECT
                v_new_ref, course_id, v_new.id, title, description, max_marks,
                COALESCE(v_new_closes, v_new.ends_on), is_published
            FROM public.assignments WHERE id = v_item.ref_id;
        ELSIF v_item.kind = 'exam' THEN
            v_new_ref := gen_random_uuid();
            INSERT INTO public.examinations (
                id, course_id, batch_id, title, description, duration_minutes, total_marks, passing_marks, start_time, end_time, is_published
            )
            SELECT
                v_new_ref, course_id, v_new.id, title, description, duration_minutes, total_marks, passing_marks,
                v_new_opens, COALESCE(v_new_closes, v_new.ends_on), is_published
            FROM public.examinations WHERE id = v_item.ref_id;
        END IF;

        INSERT INTO public.batch_items (
            batch_id, kind, ref_id, title, opens_at, closes_at, credits_max, is_mandatory, sort_order
        ) VALUES (
            v_new.id, v_item.kind, COALESCE(v_new_ref, v_item.ref_id), v_item.title,
            v_new_opens, v_new_closes, v_item.credits_max, v_item.is_mandatory, v_item.sort_order
        );
    END LOOP;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_duplicated',
        'batch',
        v_new.id,
        jsonb_build_object('source_batch_id', v_src.id, 'new_name', v_new.name, 'shift_days', COALESCE(p_shift_days, 7))
    );

    RETURN v_new;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_duplicate_batch(UUID, TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_duplicate_batch(UUID, TEXT, INT) TO authenticated;

-- 7. Cancel batch (notifies all enrolled students & flags paid students for refund follow-up)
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
        v_needs_refund := v_row.is_paid AND (
            v_enr.pay_status IN ('approved', 'verified', 'pending_review', 'pending')
            OR EXISTS (
                SELECT 1 FROM public.payments py
                WHERE py.batch_id = p_batch_id AND py.student_id = v_enr.student_id
                  AND py.status IN ('approved', 'verified', 'pending_review', 'pending')
            )
        );

        IF v_needs_refund THEN
            v_refund_flagged := v_refund_flagged + 1;
            UPDATE public.batch_enrollments
            SET status = 'cancelled',
                cancelled_at = v_ts,
                cancel_reason = v_clean_reason,
                refund_followup_needed = TRUE,
                updated_at = v_ts
            WHERE id = v_enr.enrollment_id;

            UPDATE public.payments
            SET refund_followup_needed = TRUE,
                updated_at = v_ts
            WHERE batch_id = p_batch_id AND student_id = v_enr.student_id
              AND status IN ('approved', 'verified', 'pending_review', 'pending');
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
            CASE WHEN v_needs_refund THEN ' Your fee payment is flagged for refund follow-up by our team.' ELSE '' END,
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
                CASE WHEN v_needs_refund THEN E'\n\nYour fee payment has been marked for refund follow-up.' ELSE '' END,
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

REVOKE ALL ON FUNCTION public.admin_cancel_batch(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_cancel_batch(UUID, TEXT, TIMESTAMPTZ) TO authenticated;

-- 8. Archive batch (preserves all enrollments & records) and safe delete (empty only)
CREATE OR REPLACE FUNCTION public.admin_archive_batch(p_batch_id UUID)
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
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    UPDATE public.batches
    SET status = 'archived',
        archived_at = timezone('utc'::text, now()),
        updated_at = timezone('utc'::text, now())
    WHERE id = p_batch_id
    RETURNING * INTO v_row;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_archived',
        'batch',
        v_row.id,
        jsonb_build_object('batch_name', v_row.name)
    );

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_archive_batch(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_archive_batch(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_empty_batch(p_batch_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_row public.batches%ROWTYPE;
    v_enr_count INT := 0;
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

    SELECT COUNT(*)::int INTO v_enr_count FROM public.batch_enrollments WHERE batch_id = p_batch_id;
    IF v_enr_count > 0 THEN
        RAISE EXCEPTION 'BATCH_HAS_ENROLLMENTS: Cannot hard-delete a batch with % enrollment record(s). Archive or cancel it instead.', v_enr_count;
    END IF;

    DELETE FROM public.batches WHERE id = p_batch_id;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_deleted',
        'batch',
        p_batch_id,
        jsonb_build_object('batch_name', v_row.name, 'course_id', v_row.course_id)
    );

    RETURN jsonb_build_object('success', TRUE, 'deleted_batch_id', p_batch_id);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_empty_batch(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_empty_batch(UUID) TO authenticated;

-- 9. Update batch seat total (decrease blocked below confirmed count; increase promotes waitlist)
CREATE OR REPLACE FUNCTION public.admin_update_batch_seats(
    p_batch_id UUID,
    p_new_seats_total INT,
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
    v_row public.batches%ROWTYPE;
    v_old_seats INT;
    v_confirmed_count INT;
    v_promoted INT := 0;
BEGIN
    IF p_new_seats_total IS NULL OR p_new_seats_total < 1 THEN
        RAISE EXCEPTION 'Total seats must be at least 1';
    END IF;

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

    SELECT COUNT(*)::int INTO v_confirmed_count
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND status IN ('confirmed', 'completed');

    IF p_new_seats_total < v_confirmed_count THEN
        RAISE EXCEPTION 'SEATS_BELOW_CONFIRMED: Cannot reduce seats to % because % confirmed student(s) already hold seats.',
            p_new_seats_total, v_confirmed_count;
    END IF;

    v_old_seats := v_row.seats_total;

    UPDATE public.batches
    SET seats_total = p_new_seats_total,
        updated_at = v_ts
    WHERE id = p_batch_id;

    IF p_new_seats_total > v_old_seats THEN
        v_promoted := public._batch_promote_waitlist_internal(p_batch_id, v_ts);
    END IF;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_seats_updated',
        'batch',
        p_batch_id,
        jsonb_build_object(
            'old_seats_total', v_old_seats,
            'new_seats_total', p_new_seats_total,
            'confirmed_count', v_confirmed_count,
            'waitlist_promoted', v_promoted
        )
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'old_seats_total', v_old_seats,
        'new_seats_total', p_new_seats_total,
        'promoted_count', v_promoted,
        'seat_summary', public.get_batch_seat_summary(p_batch_id, v_ts)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_batch_seats(UUID, INT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_batch_seats(UUID, INT, TIMESTAMPTZ) TO authenticated;

-- 10. Applicants & Seats list (admin/instructor scoped)
CREATE OR REPLACE FUNCTION public.admin_get_batch_applicants(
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
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_seat_summary JSONB;
    v_applicants JSONB;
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
        RAISE EXCEPTION 'Forbidden: You do not have access to this batch roster';
    END IF;

    v_seat_summary := public.get_batch_seat_summary(p_batch_id, v_ts);

    SELECT COALESCE(jsonb_agg(row_obj ORDER BY (row_obj->>'created_at') ASC), '[]'::jsonb)
    INTO v_applicants
    FROM (
        SELECT jsonb_build_object(
            'id', be.id,
            'batch_id', be.batch_id,
            'student_id', be.student_id,
            'status', be.status,
            'reserved_until', be.reserved_until,
            'payment_id', be.payment_id,
            'joined_at', be.joined_at,
            'cancelled_at', be.cancelled_at,
            'cancel_reason', be.cancel_reason,
            'refund_followup_needed', be.refund_followup_needed,
            'created_at', be.created_at,
            'waitlist_position', CASE
                WHEN be.status = 'waitlisted' THEN (
                    SELECT COUNT(*)::int FROM public.batch_enrollments be2
                    WHERE be2.batch_id = p_batch_id
                      AND be2.status = 'waitlisted'
                      AND be2.created_at <= be.created_at
                )
                ELSE NULL
            END,
            'student', jsonb_build_object(
                'id', p.id,
                'full_name', p.full_name,
                'email', p.email,
                'phone', p.phone,
                'college_name', p.college_name,
                'department', p.department
            ),
            'payment', (
                SELECT jsonb_build_object(
                    'id', pay.id,
                    'status', pay.status,
                    'amount', pay.amount,
                    'reference_code', pay.reference_code,
                    'utr', pay.utr,
                    'proof_path', pay.proof_path,
                    'refund_followup_needed', pay.refund_followup_needed,
                    'created_at', pay.created_at
                )
                FROM public.payments pay
                WHERE (pay.id = be.payment_id OR (pay.batch_id = p_batch_id AND pay.student_id = be.student_id))
                ORDER BY pay.created_at DESC
                LIMIT 1
            )
        ) AS row_obj
        FROM public.batch_enrollments be
        JOIN public.profiles p ON p.id = be.student_id
        WHERE be.batch_id = p_batch_id
    ) sub;

    RETURN jsonb_build_object(
        'batch', to_jsonb(v_batch),
        'seat_summary', v_seat_summary,
        'applicants', v_applicants
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_batch_applicants(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_batch_applicants(UUID, TIMESTAMPTZ) TO authenticated;

-- 11. Approve / Reject / Remove batch applicant (logs activity_logs + promotes waitlist on seat release)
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
    v_promoted INT := 0;
BEGIN
    SELECT * INTO v_enr FROM public.batch_enrollments WHERE id = p_enrollment_id FOR UPDATE;
    IF v_enr.id IS NULL THEN
        RAISE EXCEPTION 'Batch enrollment not found';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = v_enr.batch_id FOR UPDATE;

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
        UPDATE public.batch_enrollments
        SET status = 'removed',
            cancelled_at = v_ts,
            cancel_reason = NULLIF(TRIM(COALESCE(p_reason, '')), ''),
            reserved_until = NULL,
            updated_at = v_ts
        WHERE id = p_enrollment_id;

        v_promoted := public._batch_promote_waitlist_internal(v_batch.id, v_ts);

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_enr.student_id,
            'Batch Enrollment Updated: ' || v_batch.name,
            'Your enrollment status in "' || v_batch.name || '" was updated to removed.' ||
            CASE WHEN NULLIF(TRIM(COALESCE(p_reason, '')), '') IS NOT NULL THEN ' Reason: ' || TRIM(p_reason) ELSE '' END,
            'warning'::public.notification_type,
            '/student/my-batches'
        );

        PERFORM public._log_batch_activity(
            v_uid,
            CASE WHEN p_decision = 'reject' THEN 'batch_application_rejected' ELSE 'batch_student_removed' END,
            'batch_enrollment',
            v_enr.id,
            jsonb_build_object(
                'batch_id', v_batch.id,
                'student_id', v_enr.student_id,
                'reason', p_reason,
                'waitlist_promoted', v_promoted
            )
        );
    ELSE
        RAISE EXCEPTION 'Invalid decision "%"', p_decision;
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'enrollment_id', p_enrollment_id,
        'decision', p_decision,
        'promoted_count', v_promoted
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_decide_batch_application(UUID, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_decide_batch_application(UUID, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;

-- 12. Admin manual add student to batch (allows capacity override ONLY with explicit flag + audit reason)
CREATE OR REPLACE FUNCTION public.admin_add_student_to_batch(
    p_batch_id UUID,
    p_student_email TEXT,
    p_override_capacity BOOLEAN DEFAULT FALSE,
    p_override_reason TEXT DEFAULT NULL,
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
    v_student public.profiles%ROWTYPE;
    v_existing public.batch_enrollments%ROWTYPE;
    v_seats_used INT;
    v_override_used BOOLEAN := FALSE;
    v_clean_reason TEXT := NULLIF(TRIM(COALESCE(p_override_reason, '')), '');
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

    SELECT * INTO v_student
    FROM public.profiles
    WHERE LOWER(TRIM(email)) = LOWER(TRIM(p_student_email))
    LIMIT 1;

    IF v_student.id IS NULL THEN
        RAISE EXCEPTION 'STUDENT_NOT_FOUND: No user account found with email "%".', p_student_email;
    END IF;

    SELECT * INTO v_existing
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND student_id = v_student.id
    FOR UPDATE;

    IF v_existing.id IS NOT NULL AND v_existing.status IN ('confirmed', 'completed') THEN
        RAISE EXCEPTION 'ALREADY_CONFIRMED: Student is already confirmed in this batch.';
    END IF;

    v_seats_used := public.batch_seats_used(p_batch_id, v_ts);
    IF v_seats_used >= v_batch.seats_total THEN
        IF NOT COALESCE(p_override_capacity, FALSE) THEN
            RAISE EXCEPTION 'CAPACITY_EXCEEDED_CONFIRM_OVERRIDE: Batch is at capacity (%/% seats). Confirm capacity override with an audit reason to add.',
                v_seats_used, v_batch.seats_total;
        END IF;
        IF v_clean_reason IS NULL THEN
            RAISE EXCEPTION 'OVERRIDE_REASON_REQUIRED: Enter a reason when overriding batch seat capacity.';
        END IF;
        v_override_used := TRUE;
    END IF;

    IF v_existing.id IS NULL THEN
        INSERT INTO public.batch_enrollments (
            batch_id, student_id, status, joined_at
        ) VALUES (
            p_batch_id, v_student.id, 'confirmed', v_ts
        )
        RETURNING * INTO v_existing;
    ELSE
        UPDATE public.batch_enrollments
        SET status = 'confirmed',
            reserved_until = NULL,
            cancelled_at = NULL,
            cancel_reason = NULL,
            joined_at = COALESCE(joined_at, v_ts),
            updated_at = v_ts
        WHERE id = v_existing.id
        RETURNING * INTO v_existing;
    END IF;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
        v_student.id,
        'Added to Batch: ' || v_batch.name,
        'You have been added and confirmed in batch "' || v_batch.name || '".',
        'success'::public.notification_type,
        '/student/batches/' || v_batch.id::text
    );

    PERFORM public._log_batch_activity(
        v_uid,
        CASE WHEN v_override_used THEN 'batch_student_added_capacity_override' ELSE 'batch_student_added' END,
        'batch_enrollment',
        v_existing.id,
        jsonb_build_object(
            'batch_id', p_batch_id,
            'student_id', v_student.id,
            'student_email', v_student.email,
            'capacity_override', v_override_used,
            'override_reason', v_clean_reason,
            'seats_used_before', v_seats_used,
            'seats_total', v_batch.seats_total
        )
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'enrollment_id', v_existing.id,
        'student_id', v_student.id,
        'capacity_override', v_override_used
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_add_student_to_batch(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_add_student_to_batch(UUID, TEXT, BOOLEAN, TEXT, TIMESTAMPTZ) TO authenticated;
