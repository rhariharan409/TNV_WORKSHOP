-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 1 / PART 1B — PG_CRON JOBS)
-- Migration: 20240101000043_batch_learning_part1b_pg_cron.sql
-- Additive-only: Enables pg_cron (and pg_net when permitted), defines idempotent
-- scheduler functions taking p_now (logged into batch_scheduler_runs), and
-- registers the 4 recurring cron schedules.
-- ==============================================================================

-- 1. Enable pg_cron and pg_net safely (skip without aborting if dashboard toggle is needed)
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not auto-enable pg_cron (%). Enable it from Supabase Dashboard -> Database -> Extensions.', SQLERRM;
END
$$;

DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_net;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not auto-enable pg_net (%). Enable it from Supabase Dashboard -> Database -> Extensions.', SQLERRM;
END
$$;

-- 2. Job 1 (Every Minute): Expiry, waitlist promotion, status transitions, opened alerts & reminders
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
            SET status = 'running',
                updated_at = v_ts
            WHERE b.status = 'open'
              AND b.starts_on <= v_ts
              AND b.ends_on > v_ts
            RETURNING b.id
        )
        SELECT COUNT(*) INTO v_trans_running FROM started;

        WITH finished AS (
            UPDATE public.batches b
            SET status = 'completed',
                updated_at = v_ts
            WHERE b.status IN ('open', 'running')
              AND b.ends_on <= v_ts
            RETURNING b.id
        )
        SELECT COUNT(*) INTO v_trans_completed FROM finished;

        v_rows_affected := v_rows_affected + COALESCE(v_trans_running, 0) + COALESCE(v_trans_completed, 0);

        -- d) Newly opened batch items notifications + outbox queue (within 2h lookback, idempotent via batch_notification_log)
        FOR v_item_rec IN
            SELECT
                bi.id AS item_id,
                bi.batch_id,
                bi.kind,
                bi.title AS item_title,
                bi.opens_at,
                bi.closes_at,
                b.name AS batch_name,
                b.timezone AS batch_tz,
                be.student_id,
                p.email AS student_email,
                p.full_name AS student_name
            FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            JOIN public.batch_enrollments be ON be.batch_id = b.id AND be.status = 'confirmed'
            JOIN public.profiles p ON p.id = be.student_id
            WHERE b.status IN ('open', 'running')
              AND bi.opens_at <= v_ts
              AND bi.opens_at >= (v_ts - INTERVAL '2 hours')
              AND NOT EXISTS (
                  SELECT 1 FROM public.batch_notification_log l
                  WHERE l.batch_item_id = bi.id
                    AND l.student_id = be.student_id
                    AND l.type = 'item_opened'
              )
        LOOP
            INSERT INTO public.batch_notification_log (batch_item_id, student_id, type, sent_at)
            VALUES (v_item_rec.item_id, v_item_rec.student_id, 'item_opened', v_ts)
            ON CONFLICT (batch_item_id, student_id, type) DO NOTHING
            RETURNING id INTO v_log_id;

            IF v_log_id IS NOT NULL THEN
                v_notif_title := 'Batch Item Opened: ' || v_item_rec.item_title;
                v_notif_msg := 'Your ' || REPLACE(v_item_rec.kind, '_', ' ') || ' "' || v_item_rec.item_title ||
                               '" in batch "' || v_item_rec.batch_name || '" is now open.';

                INSERT INTO public.notifications (user_id, title, message, type, link_url)
                VALUES (
                    v_item_rec.student_id,
                    v_notif_title,
                    v_notif_msg,
                    'info'::public.notification_type,
                    '/student/batches/' || v_item_rec.batch_id::text
                );

                IF v_item_rec.student_email IS NOT NULL AND TRIM(v_item_rec.student_email) <> '' THEN
                    v_dedupe := 'item_opened:' || v_item_rec.item_id::text || ':' || v_item_rec.student_id::text;
                    INSERT INTO public.batch_email_outbox (
                        to_email, subject, body, send_after, dedupe_key, batch_id, batch_item_id, student_id
                    )
                    VALUES (
                        v_item_rec.student_email,
                        v_notif_title,
                        'Hello ' || COALESCE(v_item_rec.student_name, 'Student') || E',\n\n' || v_notif_msg ||
                        CASE
                            WHEN v_item_rec.closes_at IS NOT NULL THEN
                                E'\nCloses at: ' || TO_CHAR(v_item_rec.closes_at AT TIME ZONE v_item_rec.batch_tz, 'DD Mon YYYY HH24:MI') ||
                                ' (' || v_item_rec.batch_tz || ')'
                            ELSE ''
                        END,
                        v_ts,
                        v_dedupe,
                        v_item_rec.batch_id,
                        v_item_rec.item_id,
                        v_item_rec.student_id
                    )
                    ON CONFLICT (dedupe_key) DO NOTHING;
                END IF;

                v_rows_affected := v_rows_affected + 1;
            END IF;
        END LOOP;

        -- e) Upcoming deadline & live-class reminders (24h and 1h prior to opens_at/closes_at)
        FOR v_item_rec IN
            SELECT
                bi.id AS item_id,
                bi.batch_id,
                bi.kind,
                bi.title AS item_title,
                bi.opens_at,
                bi.closes_at,
                b.name AS batch_name,
                b.timezone AS batch_tz,
                be.student_id,
                p.email AS student_email,
                p.full_name AS student_name,
                rem.rem_type,
                rem.target_ts
            FROM public.batch_items bi
            JOIN public.batches b ON b.id = bi.batch_id
            JOIN public.batch_enrollments be ON be.batch_id = b.id AND be.status = 'confirmed'
            JOIN public.profiles p ON p.id = be.student_id
            CROSS JOIN LATERAL (
                VALUES
                    ('reminder_24h', CASE WHEN bi.kind = 'live_class' THEN bi.opens_at ELSE bi.closes_at END, INTERVAL '24 hours'),
                    ('reminder_1h',  CASE WHEN bi.kind = 'live_class' THEN bi.opens_at ELSE bi.closes_at END, INTERVAL '1 hour')
            ) AS rem(rem_type, target_ts, lead_iv)
            WHERE b.status IN ('open', 'running')
              AND rem.target_ts IS NOT NULL
              AND rem.target_ts > v_ts
              AND rem.target_ts <= (v_ts + rem.lead_iv)
              AND NOT EXISTS (
                  SELECT 1 FROM public.batch_notification_log l
                  WHERE l.batch_item_id = bi.id
                    AND l.student_id = be.student_id
                    AND l.type = rem.rem_type
              )
        LOOP
            INSERT INTO public.batch_notification_log (batch_item_id, student_id, type, sent_at)
            VALUES (v_item_rec.item_id, v_item_rec.student_id, v_item_rec.rem_type, v_ts)
            ON CONFLICT (batch_item_id, student_id, type) DO NOTHING
            RETURNING id INTO v_log_id;

            IF v_log_id IS NOT NULL THEN
                v_notif_title := CASE
                    WHEN v_item_rec.rem_type = 'reminder_1h' THEN 'Starting Soon / Due in 1 Hour: ' || v_item_rec.item_title
                    ELSE '24-Hour Reminder: ' || v_item_rec.item_title
                END;
                v_notif_msg := '"' || v_item_rec.item_title || '" in batch "' || v_item_rec.batch_name || '" at ' ||
                               TO_CHAR(v_item_rec.target_ts AT TIME ZONE v_item_rec.batch_tz, 'DD Mon YYYY HH24:MI') ||
                               ' (' || v_item_rec.batch_tz || ').';

                INSERT INTO public.notifications (user_id, title, message, type, link_url)
                VALUES (
                    v_item_rec.student_id,
                    v_notif_title,
                    v_notif_msg,
                    'info'::public.notification_type,
                    '/student/batches/' || v_item_rec.batch_id::text
                );

                IF v_item_rec.student_email IS NOT NULL AND TRIM(v_item_rec.student_email) <> '' THEN
                    v_dedupe := v_item_rec.rem_type || ':' || v_item_rec.item_id::text || ':' || v_item_rec.student_id::text;
                    INSERT INTO public.batch_email_outbox (
                        to_email, subject, body, send_after, dedupe_key, batch_id, batch_item_id, student_id
                    )
                    VALUES (
                        v_item_rec.student_email,
                        v_notif_title,
                        'Hello ' || COALESCE(v_item_rec.student_name, 'Student') || E',\n\nReminder: ' || v_notif_msg,
                        v_ts,
                        v_dedupe,
                        v_item_rec.batch_id,
                        v_item_rec.item_id,
                        v_item_rec.student_id
                    )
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

        RETURN jsonb_build_object(
            'run_id', v_run_id,
            'status', 'success',
            'rows_affected', v_rows_affected
        );
    EXCEPTION WHEN OTHERS THEN
        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'failed',
            rows_affected = v_rows_affected,
            error = LEFT(SQLERRM, 500)
        WHERE id = v_run_id;
        RAISE;
    END;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_cron_minute_tick(TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_cron_minute_tick(TIMESTAMPTZ) TO authenticated;

-- 3. Job 2 (Every 5 Minutes): Close past-due items & write 'missed' ledger entries (ON CONFLICT DO NOTHING)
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
BEGIN
    IF NOT (auth.uid() IS NULL OR public.is_super_admin() OR public.is_admin()) THEN
        RAISE EXCEPTION 'Forbidden: Cron/Admin access required';
    END IF;

    INSERT INTO public.batch_scheduler_runs (job_name, started_at, status)
    VALUES ('batch_close_items_5m', timezone('utc'::text, now()), 'running')
    RETURNING id INTO v_run_id;

    BEGIN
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
                batch_id, student_id, batch_item_id, credits_awarded, credits_max, reason, source, updated_at
            )
            SELECT
                ct.batch_id, ct.student_id, ct.batch_item_id, 0, ct.credits_max, 'missed', 'system', v_ts
            FROM closed_targets ct
            ON CONFLICT (batch_item_id, student_id) DO NOTHING
            RETURNING id
        )
        SELECT COUNT(*) INTO v_inserted FROM ins;

        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'success',
            rows_affected = COALESCE(v_inserted, 0)
        WHERE id = v_run_id;

        RETURN jsonb_build_object(
            'run_id', v_run_id,
            'status', 'success',
            'rows_affected', COALESCE(v_inserted, 0)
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

REVOKE ALL ON FUNCTION public.batch_cron_close_items_tick(TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_cron_close_items_tick(TIMESTAMPTZ) TO authenticated;

-- 4. Job 3 (Nightly): Reconcile running batches (hook ready for Phase 5 full recalculate_batch_all)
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

        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'success',
            rows_affected = v_count
        WHERE id = v_run_id;

        RETURN jsonb_build_object(
            'run_id', v_run_id,
            'status', 'success',
            'rows_affected', v_count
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

REVOKE ALL ON FUNCTION public.batch_cron_nightly_reconcile(TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_cron_nightly_reconcile(TIMESTAMPTZ) TO authenticated;

-- 5. Job 4 (Every Minute): Call Edge Function batch-send-emails via pg_net
CREATE OR REPLACE FUNCTION public.batch_cron_dispatch_emails()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_run_id UUID;
    v_base_url TEXT;
    v_secret TEXT;
    v_queued_count INT := 0;
    v_req_id BIGINT;
BEGIN
    IF NOT (auth.uid() IS NULL OR public.is_super_admin() OR public.is_admin()) THEN
        RAISE EXCEPTION 'Forbidden: Cron/Admin access required';
    END IF;

    SELECT COUNT(*) INTO v_queued_count
    FROM public.batch_email_outbox
    WHERE status = 'queued'
      AND send_after <= timezone('utc'::text, now())
      AND attempts < max_attempts;

    IF v_queued_count = 0 THEN
        INSERT INTO public.batch_scheduler_runs (job_name, started_at, finished_at, status, rows_affected)
        VALUES ('batch_dispatch_emails_1m', timezone('utc'::text, now()), timezone('utc'::text, now()), 'success', 0);
        RETURN jsonb_build_object('status', 'success', 'rows_affected', 0);
    END IF;

    v_base_url := NULLIF(TRIM(COALESCE(current_setting('app.supabase_functions_url', true), '')), '');
    v_secret := NULLIF(TRIM(COALESCE(current_setting('app.service_role_key', true), '')), '');

    IF v_base_url IS NULL OR v_secret IS NULL THEN
        INSERT INTO public.batch_scheduler_runs (
            job_name, started_at, finished_at, status, rows_affected, error
        )
        VALUES (
            'batch_dispatch_emails_1m',
            timezone('utc'::text, now()),
            timezone('utc'::text, now()),
            'skipped',
            0,
            'Configure app.supabase_functions_url and app.service_role_key for pg_net dispatch'
        )
        RETURNING id INTO v_run_id;
        RETURN jsonb_build_object('run_id', v_run_id, 'status', 'skipped');
    END IF;

    INSERT INTO public.batch_scheduler_runs (job_name, started_at, status)
    VALUES ('batch_dispatch_emails_1m', timezone('utc'::text, now()), 'running')
    RETURNING id INTO v_run_id;

    BEGIN
        SELECT net.http_post(
            url := RTRIM(v_base_url, '/') || '/batch-send-emails',
            headers := jsonb_build_object(
                'Content-Type', 'application/json',
                'Authorization', 'Bearer ' || v_secret
            ),
            body := jsonb_build_object('limit', 10)
        ) INTO v_req_id;

        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'success',
            rows_affected = LEAST(v_queued_count, 10)
        WHERE id = v_run_id;

        RETURN jsonb_build_object('run_id', v_run_id, 'status', 'success', 'request_id', v_req_id);
    EXCEPTION WHEN OTHERS THEN
        UPDATE public.batch_scheduler_runs
        SET finished_at = timezone('utc'::text, now()),
            status = 'failed',
            error = LEFT(SQLERRM, 500)
        WHERE id = v_run_id;
        RETURN jsonb_build_object('run_id', v_run_id, 'status', 'failed', 'error', SQLERRM);
    END;
END;
$$;

REVOKE ALL ON FUNCTION public.batch_cron_dispatch_emails() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.batch_cron_dispatch_emails() TO authenticated;

-- 6. Register idempotent pg_cron schedules (safe if pg_cron extension is unavailable locally)
DO $$
DECLARE
    v_job_id BIGINT;
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        -- Unschedule prior jobs cleanly before re-registering
        FOR v_job_id IN
            SELECT jobid FROM cron.job
            WHERE jobname IN (
                'batch_minute_tick',
                'batch_close_items_5m',
                'batch_nightly_reconcile',
                'batch_dispatch_emails_1m'
            )
        LOOP
            PERFORM cron.unschedule(v_job_id);
        END LOOP;

        PERFORM cron.schedule('batch_minute_tick', '* * * * *', $cron$SELECT public.batch_cron_minute_tick();$cron$);
        PERFORM cron.schedule('batch_close_items_5m', '*/5 * * * *', $cron$SELECT public.batch_cron_close_items_tick();$cron$);
        PERFORM cron.schedule('batch_nightly_reconcile', '30 18 * * *', $cron$SELECT public.batch_cron_nightly_reconcile();$cron$);
        PERFORM cron.schedule('batch_dispatch_emails_1m', '* * * * *', $cron$SELECT public.batch_cron_dispatch_emails();$cron$);
    ELSE
        RAISE NOTICE 'pg_cron extension is not installed yet; enable pg_cron and re-run to register schedules.';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not schedule pg_cron jobs automatically (%). See docs/BATCH_SCHEDULER_SETUP.md.', SQLERRM;
END
$$;
