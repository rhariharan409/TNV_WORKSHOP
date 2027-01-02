-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 4 — TIMELINE, RESCHEDULE,
-- ON-TIME NOTIFICATIONS & CALENDAR FEED SYNC)
-- Migration: 20240101000046_batch_learning_part4_schedule_and_calendar.sql
-- Additive-only:
--   1. Adds calendar_feed_version on batches & feed_sequence on batch_items
--   2. Adds batch_id + partial unique index on batch_notification_log for T-6h hold alerts
--   3. Adds admin_get_batch_timeline, admin_save_batch_item (with reschedule audit +
--      student email/in-app notices), admin_delete_batch_item, admin_bulk_apply_batch_schedule
--   4. Upgrades batch_cron_minute_tick with T-10m live reminder & T-6h seat hold expiring
--   5. Adds admin_run_scheduler_now & enhances get_scheduler_health stale detection (>5m)
--   6. Adds student batch_manage_calendar_token & get_batch_ics_payload RPCs
-- ==============================================================================

-- 1. Schema additions for ICS feed sequence/version & T-6h hold notification dedupe
ALTER TABLE public.batches
    ADD COLUMN IF NOT EXISTS calendar_feed_version INT NOT NULL DEFAULT 1;

ALTER TABLE public.batch_items
    ADD COLUMN IF NOT EXISTS feed_sequence INT NOT NULL DEFAULT 0;

ALTER TABLE public.batch_notification_log
    ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS unique_batch_notification_hold_student_type
    ON public.batch_notification_log(batch_id, student_id, type)
    WHERE batch_item_id IS NULL AND batch_id IS NOT NULL;

-- 2. Admin timeline loader (items + linked metadata + modules + reschedule audit)
CREATE OR REPLACE FUNCTION public.admin_get_batch_timeline(p_batch_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_batch public.batches%ROWTYPE;
    v_modules JSONB;
    v_items JSONB;
    v_changes JSONB;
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
        RAISE EXCEPTION 'Forbidden: Staff access required';
    END IF;

    SELECT COALESCE(jsonb_agg(m_obj ORDER BY (m_obj->>'order_index')::int ASC), '[]'::jsonb)
    INTO v_modules
    FROM (
        SELECT jsonb_build_object(
            'id', m.id,
            'title', m.title,
            'order_index', m.order_index,
            'sessions', COALESCE((
                SELECT jsonb_agg(jsonb_build_object(
                    'id', s.id, 'title', s.title, 'order_index', s.order_index
                ) ORDER BY s.order_index ASC)
                FROM public.sessions s
                WHERE s.module_id = m.id
            ), '[]'::jsonb)
        ) AS m_obj
        FROM public.modules m
        WHERE m.course_id = v_batch.course_id
    ) mods;

    SELECT COALESCE(jsonb_agg(i_obj ORDER BY (i_obj->>'opens_at') ASC, (i_obj->>'sort_order')::int ASC), '[]'::jsonb)
    INTO v_items
    FROM (
        SELECT jsonb_build_object(
            'id', bi.id,
            'batch_id', bi.batch_id,
            'kind', bi.kind,
            'ref_id', bi.ref_id,
            'title', bi.title,
            'opens_at', bi.opens_at,
            'closes_at', bi.closes_at,
            'credits_max', bi.credits_max,
            'is_mandatory', bi.is_mandatory,
            'sort_order', bi.sort_order,
            'feed_sequence', bi.feed_sequence,
            'meeting_link', (
                SELECT ls.meeting_link FROM public.live_sessions ls
                WHERE bi.kind = 'live_class' AND ls.id = bi.ref_id
                LIMIT 1
            )
        ) AS i_obj
        FROM public.batch_items bi
        WHERE bi.batch_id = p_batch_id
    ) items_sub;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', sc.id,
        'batch_item_id', sc.batch_item_id,
        'item_title', bi.title,
        'old_opens_at', sc.old_opens_at,
        'old_closes_at', sc.old_closes_at,
        'new_opens_at', sc.new_opens_at,
        'new_closes_at', sc.new_closes_at,
        'reason', sc.reason,
        'changed_at', sc.changed_at
    ) ORDER BY sc.changed_at DESC), '[]'::jsonb)
    INTO v_changes
    FROM public.batch_schedule_changes sc
    JOIN public.batch_items bi ON bi.id = sc.batch_item_id
    WHERE bi.batch_id = p_batch_id;

    RETURN jsonb_build_object(
        'batch', to_jsonb(v_batch),
        'modules', v_modules,
        'items', v_items,
        'schedule_changes', v_changes
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_batch_timeline(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_batch_timeline(UUID) TO authenticated;

-- 3. Admin create / edit / reschedule single batch item
CREATE OR REPLACE FUNCTION public.admin_save_batch_item(
    p_batch_id UUID,
    p_item JSONB
)
RETURNS public.batch_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_batch public.batches%ROWTYPE;
    v_existing public.batch_items%ROWTYPE;
    v_saved public.batch_items%ROWTYPE;
    v_item_id UUID := NULLIF(p_item->>'id', '')::uuid;
    v_kind TEXT := LOWER(TRIM(COALESCE(p_item->>'kind', 'live_class')));
    v_ref_id UUID := NULLIF(p_item->>'ref_id', '')::uuid;
    v_title TEXT := NULLIF(TRIM(COALESCE(p_item->>'title', '')), '');
    v_opens TIMESTAMPTZ := (p_item->>'opens_at')::timestamptz;
    v_closes TIMESTAMPTZ := NULLIF(p_item->>'closes_at', '')::timestamptz;
    v_credits NUMERIC := GREATEST(0, COALESCE((p_item->>'credits_max')::numeric, 0));
    v_mandatory BOOLEAN := COALESCE((p_item->>'is_mandatory')::boolean, FALSE);
    v_meeting_link TEXT := NULLIF(TRIM(COALESCE(p_item->>'meeting_link', '')), '');
    v_reason TEXT := NULLIF(TRIM(COALESCE(p_item->>'reschedule_reason', '')), '');
    v_time_changed BOOLEAN := FALSE;
    v_stu RECORD;
    v_old_str TEXT;
    v_new_str TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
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

    IF v_title IS NULL THEN
        RAISE EXCEPTION 'Item title is required';
    END IF;
    IF v_opens IS NULL THEN
        RAISE EXCEPTION 'opens_at timestamp is required';
    END IF;
    IF v_opens < v_batch.enrollment_opens_at THEN
        RAISE EXCEPTION 'TIMELINE_BEFORE_ENROLLMENT: Item cannot open before enrollment opens (%).', v_batch.enrollment_opens_at;
    END IF;
    IF v_closes IS NOT NULL AND v_closes <= v_opens THEN
        RAISE EXCEPTION 'TIMELINE_ORDER_INVALID: closes_at must be strictly after opens_at.';
    END IF;

    IF v_item_id IS NOT NULL THEN
        SELECT * INTO v_existing FROM public.batch_items WHERE id = v_item_id AND batch_id = p_batch_id FOR UPDATE;
        IF v_existing.id IS NULL THEN
            RAISE EXCEPTION 'Batch item not found';
        END IF;
        v_ref_id := COALESCE(v_ref_id, v_existing.ref_id);
        v_kind := COALESCE(NULLIF(v_kind, ''), v_existing.kind);
    END IF;

    -- Sync or create underlying entity with batch_id
    IF v_kind = 'live_class' THEN
        IF v_ref_id IS NULL THEN
            v_ref_id := gen_random_uuid();
            INSERT INTO public.live_sessions (
                id, course_id, batch_id, title, scheduled_date, start_time, end_time, meeting_link, is_published
            ) VALUES (
                v_ref_id,
                v_batch.course_id,
                v_batch.id,
                v_title,
                (v_opens AT TIME ZONE v_batch.timezone)::date,
                TO_CHAR(v_opens AT TIME ZONE v_batch.timezone, 'HH24:MI'),
                TO_CHAR(COALESCE(v_closes, v_opens + INTERVAL '90 minutes') AT TIME ZONE v_batch.timezone, 'HH24:MI'),
                COALESCE(v_meeting_link, v_batch.meeting_link, 'https://meet.google.com/new'),
                TRUE
            );
        ELSE
            UPDATE public.live_sessions
            SET title = v_title,
                batch_id = v_batch.id,
                scheduled_date = (v_opens AT TIME ZONE v_batch.timezone)::date,
                start_time = TO_CHAR(v_opens AT TIME ZONE v_batch.timezone, 'HH24:MI'),
                end_time = TO_CHAR(COALESCE(v_closes, v_opens + INTERVAL '90 minutes') AT TIME ZONE v_batch.timezone, 'HH24:MI'),
                meeting_link = COALESCE(v_meeting_link, meeting_link)
            WHERE id = v_ref_id;
        END IF;
    ELSIF v_kind = 'assignment' THEN
        IF v_ref_id IS NULL THEN
            v_ref_id := gen_random_uuid();
            INSERT INTO public.assignments (
                id, course_id, batch_id, title, description, due_date, is_published
            ) VALUES (
                v_ref_id,
                v_batch.course_id,
                v_batch.id,
                v_title,
                'Batch assignment: ' || v_title,
                COALESCE(v_closes, v_batch.ends_on),
                TRUE
            );
        ELSE
            UPDATE public.assignments
            SET title = v_title,
                batch_id = v_batch.id,
                due_date = COALESCE(v_closes, due_date)
            WHERE id = v_ref_id;
        END IF;
    ELSIF v_kind = 'exam' THEN
        IF v_ref_id IS NULL THEN
            v_ref_id := gen_random_uuid();
            INSERT INTO public.examinations (
                id, course_id, batch_id, title, duration_minutes, total_marks, passing_marks, start_time, end_time, is_published
            ) VALUES (
                v_ref_id,
                v_batch.course_id,
                v_batch.id,
                v_title,
                60,
                100,
                50,
                v_opens,
                COALESCE(v_closes, v_batch.ends_on),
                TRUE
            );
        ELSE
            UPDATE public.examinations
            SET title = v_title,
                batch_id = v_batch.id,
                start_time = v_opens,
                end_time = COALESCE(v_closes, end_time)
            WHERE id = v_ref_id;
        END IF;
    ELSIF v_kind = 'lesson' THEN
        IF v_ref_id IS NULL THEN
            SELECT s.id INTO v_ref_id
            FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE m.course_id = v_batch.course_id
            ORDER BY m.order_index ASC, s.order_index ASC
            LIMIT 1;
        END IF;
        IF v_ref_id IS NULL THEN
            RAISE EXCEPTION 'LESSON_SESSION_REQUIRED: Add at least one session in Content & Modules before adding a lesson release.';
        END IF;
    ELSE
        RAISE EXCEPTION 'Unsupported item kind "%"', v_kind;
    END IF;

    IF v_existing.id IS NULL THEN
        INSERT INTO public.batch_items (
            batch_id, kind, ref_id, title, opens_at, closes_at, credits_max, is_mandatory, sort_order, feed_sequence
        ) VALUES (
            v_batch.id,
            v_kind,
            v_ref_id,
            v_title,
            v_opens,
            v_closes,
            v_credits,
            v_mandatory,
            COALESCE((p_item->>'sort_order')::int, (
                SELECT COALESCE(MAX(sort_order), 0) + 1 FROM public.batch_items WHERE batch_id = v_batch.id
            )),
            0
        )
        RETURNING * INTO v_saved;

        UPDATE public.batches
        SET calendar_feed_version = calendar_feed_version + 1
        WHERE id = v_batch.id;

        PERFORM public._log_batch_activity(
            v_uid,
            'batch_item_created',
            'batch_item',
            v_saved.id,
            jsonb_build_object('batch_id', v_batch.id, 'kind', v_kind, 'title', v_title, 'opens_at', v_opens)
        );
    ELSE
        v_time_changed := (v_existing.opens_at IS DISTINCT FROM v_opens) OR (v_existing.closes_at IS DISTINCT FROM v_closes);

        UPDATE public.batch_items
        SET title = v_title,
            ref_id = v_ref_id,
            opens_at = v_opens,
            closes_at = v_closes,
            credits_max = CASE
                -- Preserve existing credits when postponing live class if omitted, else update cleanly
                WHEN p_item ? 'credits_max' THEN v_credits
                ELSE credits_max
            END,
            is_mandatory = v_mandatory,
            feed_sequence = CASE WHEN v_time_changed THEN feed_sequence + 1 ELSE feed_sequence END
        WHERE id = v_existing.id
        RETURNING * INTO v_saved;

        IF v_time_changed THEN
            INSERT INTO public.batch_schedule_changes (
                batch_item_id, old_opens_at, old_closes_at, new_opens_at, new_closes_at, changed_by, reason
            ) VALUES (
                v_saved.id,
                v_existing.opens_at,
                v_existing.closes_at,
                v_opens,
                v_closes,
                v_uid,
                COALESCE(v_reason, 'Schedule updated by administrator')
            );

            UPDATE public.batches
            SET calendar_feed_version = calendar_feed_version + 1
            WHERE id = v_batch.id;

            v_old_str := TO_CHAR(v_existing.opens_at AT TIME ZONE v_batch.timezone, 'DD Mon YYYY HH12:MI AM');
            v_new_str := TO_CHAR(v_opens AT TIME ZONE v_batch.timezone, 'DD Mon YYYY HH12:MI AM');

            FOR v_stu IN
                SELECT be.student_id, p.email, p.full_name
                FROM public.batch_enrollments be
                JOIN public.profiles p ON p.id = be.student_id
                WHERE be.batch_id = v_batch.id AND be.status IN ('confirmed', 'reserved')
            LOOP
                INSERT INTO public.notifications (user_id, title, message, type, link_url)
                VALUES (
                    v_stu.student_id,
                    'Schedule Updated: ' || v_title,
                    '"' || v_title || '" in ' || v_batch.name || ' moved from ' || v_old_str || ' to ' || v_new_str || ' (' || v_batch.timezone || ').' ||
                    CASE WHEN v_reason IS NOT NULL THEN ' Note: ' || v_reason ELSE '' END,
                    'info'::public.notification_type,
                    '/student/batches/' || v_batch.id::text
                );

                IF v_stu.email IS NOT NULL AND TRIM(v_stu.email) <> '' THEN
                    INSERT INTO public.batch_email_outbox (
                        to_email, subject, body, send_after, dedupe_key, batch_id, batch_item_id, student_id
                    ) VALUES (
                        v_stu.email,
                        'Schedule Updated: ' || v_title,
                        'Hello ' || COALESCE(v_stu.full_name, 'Student') || E',\n\n"' || v_title || '" in "' || v_batch.name ||
                        '" has been rescheduled.\nPrevious time: ' || v_old_str || ' (' || v_batch.timezone || ')' ||
                        E'\nNew time: ' || v_new_str || ' (' || v_batch.timezone || ')' ||
                        CASE WHEN v_reason IS NOT NULL THEN E'\nReason: ' || v_reason ELSE '' END,
                        timezone('utc'::text, now()),
                        'reschedule:' || v_saved.id::text || ':seq:' || v_saved.feed_sequence::text || ':' || v_stu.student_id::text,
                        v_batch.id,
                        v_saved.id,
                        v_stu.student_id
                    )
                    ON CONFLICT (dedupe_key) DO NOTHING;
                END IF;
            END LOOP;
        END IF;

        PERFORM public._log_batch_activity(
            v_uid,
            CASE WHEN v_time_changed THEN 'batch_item_rescheduled' ELSE 'batch_item_updated' END,
            'batch_item',
            v_saved.id,
            jsonb_build_object(
                'batch_id', v_batch.id,
                'title', v_title,
                'old_opens_at', v_existing.opens_at,
                'new_opens_at', v_opens,
                'reason', v_reason
            )
        );
    END IF;

    RETURN v_saved;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_save_batch_item(UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_save_batch_item(UUID, JSONB) TO authenticated;

-- 4. Delete single batch item
CREATE OR REPLACE FUNCTION public.admin_delete_batch_item(
    p_batch_id UUID,
    p_item_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_batch public.batches%ROWTYPE;
    v_existing public.batch_items%ROWTYPE;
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

    SELECT * INTO v_existing FROM public.batch_items WHERE id = p_item_id AND batch_id = p_batch_id FOR UPDATE;
    IF v_existing.id IS NULL THEN
        RAISE EXCEPTION 'Batch item not found';
    END IF;

    DELETE FROM public.batch_items WHERE id = p_item_id;
    UPDATE public.batches SET calendar_feed_version = calendar_feed_version + 1 WHERE id = p_batch_id;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_item_deleted',
        'batch_item',
        p_item_id,
        jsonb_build_object('batch_id', p_batch_id, 'title', v_existing.title, 'kind', v_existing.kind)
    );

    RETURN jsonb_build_object('success', TRUE, 'deleted_id', p_item_id);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_batch_item(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_batch_item(UUID, UUID) TO authenticated;

-- 5. Transactional bulk schedule apply with idempotent deduplication
CREATE OR REPLACE FUNCTION public.admin_bulk_apply_batch_schedule(
    p_batch_id UUID,
    p_items JSONB,
    p_source TEXT DEFAULT 'wizard'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_batch public.batches%ROWTYPE;
    v_item JSONB;
    v_kind TEXT;
    v_title TEXT;
    v_opens TIMESTAMPTZ;
    v_closes TIMESTAMPTZ;
    v_ref_id UUID;
    v_inserted INT := 0;
    v_skipped INT := 0;
    v_saved public.batch_items%ROWTYPE;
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

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
        RAISE EXCEPTION 'Schedule items array required';
    END IF;

    FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
    LOOP
        v_kind := LOWER(TRIM(COALESCE(v_item->>'kind', 'live_class')));
        v_title := NULLIF(TRIM(COALESCE(v_item->>'title', '')), '');
        v_opens := (v_item->>'opens_at')::timestamptz;
        v_closes := NULLIF(v_item->>'closes_at', '')::timestamptz;
        v_ref_id := NULLIF(v_item->>'ref_id', '')::uuid;

        IF v_title IS NULL OR v_opens IS NULL THEN
            RAISE EXCEPTION 'Every item must include title and opens_at';
        END IF;

        -- Idempotent dedupe by (batch, kind, ref_id/title, opens_at)
        IF EXISTS (
            SELECT 1 FROM public.batch_items bi
            WHERE bi.batch_id = p_batch_id
              AND bi.kind = v_kind
              AND bi.opens_at = v_opens
              AND (
                  (v_ref_id IS NOT NULL AND bi.ref_id = v_ref_id)
                  OR LOWER(TRIM(bi.title)) = LOWER(TRIM(v_title))
              )
        ) THEN
            v_skipped := v_skipped + 1;
            CONTINUE;
        END IF;

        v_saved := public.admin_save_batch_item(p_batch_id, v_item);
        IF v_saved.id IS NOT NULL THEN
            v_inserted := v_inserted + 1;
        END IF;
    END LOOP;

    PERFORM public._log_batch_activity(
        v_uid,
        'batch_schedule_bulk_applied',
        'batch',
        p_batch_id,
        jsonb_build_object('source', p_source, 'inserted', v_inserted, 'skipped_duplicates', v_skipped)
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'inserted', v_inserted,
        'skipped_duplicates', v_skipped
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_bulk_apply_batch_schedule(UUID, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_bulk_apply_batch_schedule(UUID, JSONB, TEXT) TO authenticated;

-- 6. Upgrade batch_cron_minute_tick with T-10m live reminder & T-6h seat hold expiring alerts
CREATE OR REPLACE FUNCTION public.batch_cron_minute_tick(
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
    v_rows_affected INT := 0;
    v_exp RECORD;
    v_promoted INT := 0;
    v_trans_running INT := 0;
    v_trans_completed INT := 0;
    v_wait_batch RECORD;
    v_item_rec RECORD;
    v_hold_rec RECORD;
    v_log_id UUID;
    v_notif_title TEXT;
    v_notif_msg TEXT;
    v_dedupe TEXT;
BEGIN
    IF NOT (auth.uid() IS NULL OR public.is_super_admin() OR public.is_admin()) THEN
        RAISE EXCEPTION 'Forbidden: Cron/Admin access required';
    END IF;

    INSERT INTO public.batch_scheduler_runs (job_name, started_at, status)
    VALUES ('batch_minute_tick', timezone('utc'::text, now()), 'running')
    RETURNING id INTO v_run_id;

    BEGIN
        -- a) Expire stale unpaid/unapproved seat holds + auto-promote waitlist
        SELECT * INTO v_exp FROM public._batch_expire_unpaid_reservations_internal(v_ts);
        v_rows_affected := v_rows_affected + COALESCE(v_exp.expired_count, 0) + COALESCE(v_exp.promoted_count, 0);

        -- b) Safety waitlist pass on open/running batches that have spare seats
        FOR v_wait_batch IN
            SELECT b.id
            FROM public.batches b
            WHERE b.status IN ('open', 'running')
              AND EXISTS (
                  SELECT 1 FROM public.batch_enrollments be
                  WHERE be.batch_id = b.id AND be.status = 'waitlisted'
              )
            ORDER BY b.starts_on ASC
            FOR UPDATE OF b SKIP LOCKED
        LOOP
            v_promoted := public._batch_promote_waitlist_internal(v_wait_batch.id, v_ts);
            v_rows_affected := v_rows_affected + COALESCE(v_promoted, 0);
        END LOOP;

        -- c) Status transitions: open -> running at starts_on, open/running -> completed at ends_on
        WITH started AS (
            UPDATE public.batches b
            SET status = 'running', updated_at = v_ts
            WHERE b.status = 'open' AND b.starts_on <= v_ts AND b.ends_on > v_ts
            RETURNING b.id
        )
        SELECT COUNT(*) INTO v_trans_running FROM started;

        WITH finished AS (
            UPDATE public.batches b
            SET status = 'completed', updated_at = v_ts
            WHERE b.status IN ('open', 'running') AND b.ends_on <= v_ts
            RETURNING b.id
        )
        SELECT COUNT(*) INTO v_trans_completed FROM finished;

        v_rows_affected := v_rows_affected + COALESCE(v_trans_running, 0) + COALESCE(v_trans_completed, 0);

        -- d) Newly opened items (within 2h lookback, idempotent)
        FOR v_item_rec IN
            SELECT
                bi.id AS item_id, bi.batch_id, bi.kind, bi.title AS item_title,
                bi.opens_at, bi.closes_at, b.name AS batch_name, b.timezone AS batch_tz,
                be.student_id, p.email AS student_email, p.full_name AS student_name
            FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            JOIN public.batch_enrollments be ON be.batch_id = b.id AND be.status = 'confirmed'
            JOIN public.profiles p ON p.id = be.student_id
            WHERE b.status IN ('open', 'running')
              AND bi.opens_at <= v_ts
              AND bi.opens_at >= (v_ts - INTERVAL '2 hours')
              AND NOT EXISTS (
                  SELECT 1 FROM public.batch_notification_log l
                  WHERE l.batch_item_id = bi.id AND l.student_id = be.student_id AND l.type = 'item_opened'
              )
        LOOP
            INSERT INTO public.batch_notification_log (batch_id, batch_item_id, student_id, type, sent_at)
            VALUES (v_item_rec.batch_id, v_item_rec.item_id, v_item_rec.student_id, 'item_opened', v_ts)
            ON CONFLICT (batch_item_id, student_id, type) DO NOTHING
            RETURNING id INTO v_log_id;

            IF v_log_id IS NOT NULL THEN
                v_notif_title := 'Batch Item Opened: ' || v_item_rec.item_title;
                v_notif_msg := 'Your ' || REPLACE(v_item_rec.kind, '_', ' ') || ' "' || v_item_rec.item_title ||
                               '" in batch "' || v_item_rec.batch_name || '" is now open.';

                INSERT INTO public.notifications (user_id, title, message, type, link_url)
                VALUES (v_item_rec.student_id, v_notif_title, v_notif_msg, 'info'::public.notification_type, '/student/batches/' || v_item_rec.batch_id::text);

                IF v_item_rec.student_email IS NOT NULL AND TRIM(v_item_rec.student_email) <> '' THEN
                    v_dedupe := 'item_opened:' || v_item_rec.item_id::text || ':' || v_item_rec.student_id::text;
                    INSERT INTO public.batch_email_outbox (to_email, subject, body, send_after, dedupe_key, batch_id, batch_item_id, student_id)
                    VALUES (v_item_rec.student_email, v_notif_title, 'Hello ' || COALESCE(v_item_rec.student_name, 'Student') || E',\n\n' || v_notif_msg, v_ts, v_dedupe, v_item_rec.batch_id, v_item_rec.item_id, v_item_rec.student_id)
                    ON CONFLICT (dedupe_key) DO NOTHING;
                END IF;
                v_rows_affected := v_rows_affected + 1;
            END IF;
        END LOOP;

        -- e) Reminders at T-24h, T-1h (all), and T-10m (live_class)
        FOR v_item_rec IN
            SELECT
                bi.id AS item_id, bi.batch_id, bi.kind, bi.title AS item_title,
                b.name AS batch_name, b.timezone AS batch_tz,
                be.student_id, p.email AS student_email, p.full_name AS student_name,
                rem.rem_type, rem.target_ts
            FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            JOIN public.batch_enrollments be ON be.batch_id = b.id AND be.status = 'confirmed'
            JOIN public.profiles p ON p.id = be.student_id
            CROSS JOIN LATERAL (
                VALUES
                    ('reminder_24h', CASE WHEN bi.kind = 'live_class' THEN bi.opens_at ELSE bi.closes_at END, INTERVAL '24 hours', TRUE),
                    ('reminder_1h',  CASE WHEN bi.kind = 'live_class' THEN bi.opens_at ELSE bi.closes_at END, INTERVAL '1 hour', TRUE),
                    ('reminder_10m', bi.opens_at, INTERVAL '10 minutes', bi.kind = 'live_class')
            ) AS rem(rem_type, target_ts, lead_iv, enabled)
            WHERE b.status IN ('open', 'running')
              AND rem.enabled = TRUE
              AND rem.target_ts IS NOT NULL
              AND rem.target_ts > v_ts
              AND rem.target_ts <= (v_ts + rem.lead_iv)
              AND NOT EXISTS (
                  SELECT 1 FROM public.batch_notification_log l
                  WHERE l.batch_item_id = bi.id AND l.student_id = be.student_id AND l.type = rem.rem_type
              )
        LOOP
            INSERT INTO public.batch_notification_log (batch_id, batch_item_id, student_id, type, sent_at)
            VALUES (v_item_rec.batch_id, v_item_rec.item_id, v_item_rec.student_id, v_item_rec.rem_type, v_ts)
            ON CONFLICT (batch_item_id, student_id, type) DO NOTHING
            RETURNING id INTO v_log_id;

            IF v_log_id IS NOT NULL THEN
                v_notif_title := CASE
                    WHEN v_item_rec.rem_type = 'reminder_10m' THEN 'Live Class Starting in 10 Minutes: ' || v_item_rec.item_title
                    WHEN v_item_rec.rem_type = 'reminder_1h'  THEN 'Starting Soon / Due in 1 Hour: ' || v_item_rec.item_title
                    ELSE '24-Hour Reminder: ' || v_item_rec.item_title
                END;
                v_notif_msg := '"' || v_item_rec.item_title || '" in batch "' || v_item_rec.batch_name || '" at ' ||
                               TO_CHAR(v_item_rec.target_ts AT TIME ZONE v_item_rec.batch_tz, 'DD Mon YYYY HH12:MI AM') ||
                               ' (' || v_item_rec.batch_tz || ').';

                INSERT INTO public.notifications (user_id, title, message, type, link_url)
                VALUES (v_item_rec.student_id, v_notif_title, v_notif_msg, 'info'::public.notification_type, '/student/batches/' || v_item_rec.batch_id::text);

                IF v_item_rec.student_email IS NOT NULL AND TRIM(v_item_rec.student_email) <> '' THEN
                    v_dedupe := v_item_rec.rem_type || ':' || v_item_rec.item_id::text || ':' || v_item_rec.student_id::text;
                    INSERT INTO public.batch_email_outbox (to_email, subject, body, send_after, dedupe_key, batch_id, batch_item_id, student_id)
                    VALUES (v_item_rec.student_email, v_notif_title, 'Hello ' || COALESCE(v_item_rec.student_name, 'Student') || E',\n\nReminder: ' || v_notif_msg, v_ts, v_dedupe, v_item_rec.batch_id, v_item_rec.item_id, v_item_rec.student_id)
                    ON CONFLICT (dedupe_key) DO NOTHING;
                END IF;
                v_rows_affected := v_rows_affected + 1;
            END IF;
        END LOOP;

        -- f) Seat hold expiring reminder at T-6h
        FOR v_hold_rec IN
            SELECT be.batch_id, be.student_id, be.reserved_until, b.name AS batch_name, b.timezone AS batch_tz,
                   p.email AS student_email, p.full_name AS student_name
            FROM public.batch_enrollments be
            JOIN public.batches b ON b.id = be.batch_id
            JOIN public.profiles p ON p.id = be.student_id
            WHERE be.status = 'reserved'
              AND be.reserved_until IS NOT NULL
              AND be.reserved_until > v_ts
              AND be.reserved_until <= (v_ts + INTERVAL '6 hours')
              AND NOT EXISTS (
                  SELECT 1 FROM public.batch_notification_log l
                  WHERE l.batch_id = be.batch_id AND l.batch_item_id IS NULL
                    AND l.student_id = be.student_id AND l.type = 'seat_hold_6h'
              )
        LOOP
            INSERT INTO public.batch_notification_log (batch_id, batch_item_id, student_id, type, sent_at)
            VALUES (v_hold_rec.batch_id, NULL, v_hold_rec.student_id, 'seat_hold_6h', v_ts)
            ON CONFLICT (batch_id, student_id, type) WHERE batch_item_id IS NULL AND batch_id IS NOT NULL DO NOTHING
            RETURNING id INTO v_log_id;

            IF v_log_id IS NOT NULL THEN
                v_notif_title := 'Seat Hold Expiring Soon: ' || v_hold_rec.batch_name;
                v_notif_msg := 'Your reserved seat in "' || v_hold_rec.batch_name || '" expires at ' ||
                               TO_CHAR(v_hold_rec.reserved_until AT TIME ZONE v_hold_rec.batch_tz, 'DD Mon YYYY HH12:MI AM') ||
                               '. Submit payment proof before expiry to keep your seat.';

                INSERT INTO public.notifications (user_id, title, message, type, link_url)
                VALUES (v_hold_rec.student_id, v_notif_title, v_notif_msg, 'warning'::public.notification_type, '/student/batch-courses/' || v_hold_rec.batch_id::text || '/pay');

                IF v_hold_rec.student_email IS NOT NULL AND TRIM(v_hold_rec.student_email) <> '' THEN
                    v_dedupe := 'seat_hold_6h:' || v_hold_rec.batch_id::text || ':' || v_hold_rec.student_id::text;
                    INSERT INTO public.batch_email_outbox (to_email, subject, body, send_after, dedupe_key, batch_id, student_id)
                    VALUES (v_hold_rec.student_email, v_notif_title, 'Hello ' || COALESCE(v_hold_rec.student_name, 'Student') || E',\n\n' || v_notif_msg, v_ts, v_dedupe, v_hold_rec.batch_id, v_hold_rec.student_id)
                    ON CONFLICT (dedupe_key) DO NOTHING;
                END IF;
                v_rows_affected := v_rows_affected + 1;
            END IF;
        END LOOP;

        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'success',
            rows_affected = v_rows_affected
        WHERE id = v_run_id;

        RETURN jsonb_build_object('run_id', v_run_id, 'status', 'success', 'rows_affected', v_rows_affected);
    EXCEPTION WHEN OTHERS THEN
        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()), status = 'failed', rows_affected = v_rows_affected, error = LEFT(SQLERRM, 500)
        WHERE id = v_run_id;
        RAISE;
    END;
END;
$$;

-- 7. Enhance get_scheduler_health (with stale >5m alert) + admin_run_scheduler_now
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
    v_latest_by_job JSONB;
    v_stale_alert BOOLEAN := FALSE;
    v_last_minute_run TIMESTAMPTZ;
BEGIN
    IF NOT (
        public.is_super_admin()
        OR public.has_permission('batches.scheduler')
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

    SELECT MAX(started_at) INTO v_last_minute_run
    FROM public.batch_scheduler_runs
    WHERE job_name = 'batch_minute_tick' AND status IN ('success', 'ok');

    IF v_last_minute_run IS NULL OR v_last_minute_run < (v_ts - INTERVAL '5 minutes') THEN
        v_stale_alert := TRUE;
    END IF;

    SELECT COALESCE(jsonb_agg(j_obj), '[]'::jsonb)
    INTO v_latest_by_job
    FROM (
        SELECT DISTINCT ON (job_name)
            jsonb_build_object(
                'job_name', job_name,
                'last_run_at', started_at,
                'finished_at', finished_at,
                'status', status,
                'rows_affected', rows_affected,
                'error', error
            ) AS j_obj
        FROM public.batch_scheduler_runs
        ORDER BY job_name, started_at DESC
    ) latest;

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
        'stale_alert', v_stale_alert,
        'last_minute_tick_at', v_last_minute_run,
        'latest_by_job', v_latest_by_job,
        'runs', v_runs,
        'outbox', v_outbox
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_run_scheduler_now(
    p_job TEXT DEFAULT 'all',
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
    v_min JSONB := NULL;
    v_close JSONB := NULL;
    v_disp JSONB := NULL;
BEGIN
    IF NOT (
        public.is_super_admin()
        OR public.has_permission('batches.scheduler')
        OR public.is_admin()
    ) THEN
        RAISE EXCEPTION 'Forbidden: Admin access required';
    END IF;

    IF p_job IN ('all', 'batch_minute_tick') THEN
        v_min := public.batch_cron_minute_tick(v_ts);
    END IF;
    IF p_job IN ('all', 'batch_close_items_5m') THEN
        v_close := public.batch_cron_close_items_tick(v_ts);
    END IF;
    IF p_job IN ('all', 'batch_dispatch_emails_1m') THEN
        v_disp := public.batch_cron_dispatch_emails();
    END IF;

    PERFORM public._log_batch_activity(
        v_uid,
        'scheduler_run_now',
        'batch_scheduler',
        NULL,
        jsonb_build_object('job', p_job, 'at', v_ts)
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'minute_tick', v_min,
        'close_items', v_close,
        'dispatch_emails', v_disp
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_run_scheduler_now(TEXT, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_run_scheduler_now(TEXT, TIMESTAMPTZ) TO authenticated;

-- 8. Private Calendar Feed Token Management & ICS payload RPCs
CREATE OR REPLACE FUNCTION public.batch_manage_calendar_token(
    p_batch_id UUID,
    p_action TEXT,
    p_token_hash TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_active public.batch_calendar_tokens%ROWTYPE;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_batch_member(p_batch_id, v_uid) THEN
        RAISE EXCEPTION 'Forbidden: Confirmed batch membership required';
    END IF;

    IF p_action = 'status' THEN
        SELECT * INTO v_active
        FROM public.batch_calendar_tokens
        WHERE batch_id = p_batch_id AND student_id = v_uid AND revoked_at IS NULL
        ORDER BY created_at DESC
        LIMIT 1;

        RETURN jsonb_build_object(
            'has_active_token', (v_active.id IS NOT NULL),
            'created_at', v_active.created_at
        );
    ELSIF p_action = 'revoke' THEN
        UPDATE public.batch_calendar_tokens
        SET revoked_at = timezone('utc'::text, now())
        WHERE batch_id = p_batch_id AND student_id = v_uid AND revoked_at IS NULL;

        RETURN jsonb_build_object('has_active_token', FALSE, 'revoked', TRUE);
    ELSIF p_action = 'rotate' THEN
        IF p_token_hash IS NULL OR LENGTH(TRIM(p_token_hash)) < 16 THEN
            RAISE EXCEPTION 'Valid token_hash required';
        END IF;

        UPDATE public.batch_calendar_tokens
        SET revoked_at = timezone('utc'::text, now())
        WHERE batch_id = p_batch_id AND student_id = v_uid AND revoked_at IS NULL;

        INSERT INTO public.batch_calendar_tokens (batch_id, student_id, token_hash)
        VALUES (p_batch_id, v_uid, TRIM(p_token_hash))
        RETURNING * INTO v_active;

        RETURN jsonb_build_object(
            'has_active_token', TRUE,
            'created_at', v_active.created_at
        );
    ELSE
        RAISE EXCEPTION 'Unsupported action "%"', p_action;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_manage_calendar_token(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_manage_calendar_token(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_batch_ics_payload(p_batch_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_batch public.batches%ROWTYPE;
    v_course_title TEXT;
    v_items JSONB;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
        OR public.is_batch_member(p_batch_id, v_uid)
    ) THEN
        RAISE EXCEPTION 'Forbidden: Confirmed batch membership required';
    END IF;

    SELECT title INTO v_course_title FROM public.courses WHERE id = v_batch.course_id;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', bi.id,
        'kind', bi.kind,
        'title', bi.title,
        'opens_at', bi.opens_at,
        'closes_at', bi.closes_at,
        'feed_sequence', bi.feed_sequence
    ) ORDER BY bi.opens_at ASC, bi.sort_order ASC), '[]'::jsonb)
    INTO v_items
    FROM public.batch_items bi
    WHERE bi.batch_id = p_batch_id;

    RETURN jsonb_build_object(
        'batch_id', v_batch.id,
        'batch_name', v_batch.name,
        'course_title', COALESCE(v_course_title, v_batch.name),
        'timezone', v_batch.timezone,
        'mode', v_batch.mode,
        'venue', v_batch.venue,
        'feed_version', v_batch.calendar_feed_version,
        'items', v_items
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_batch_ics_payload(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_batch_ics_payload(UUID) TO authenticated;
