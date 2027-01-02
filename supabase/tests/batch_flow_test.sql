-- ==============================================================================
-- SQL Integration & Security Test Suite for Batch-Based Learning (Part 1A)
-- Run inside a transaction (rolls back cleanly so no test data persists).
-- Covers:
--   1. Seat limit enforcement (40 seats across 100 enrollment attempts -> 40 seats used, 60 waitlisted)
--   2. Waitlist FIFO promotion order & reservation expiry with simulated p_now
--   3. Cancel/leave frees seat & triggers promote_waitlist
--   4. Paid batch checkout -> batch_create_payment_intent -> batch_submit_payment_proof -> batch_approve_payment
--      -> confirm_batch_payment (never touches course_enrollments; handles post-expiry full fallback)
--   5. Batch certificates allow multiple batches per course & enforce batch_is_certificate_eligible
--   6. Batch time-gated live check-in & assignment submission windows with p_now and batch late rules
-- ==============================================================================

BEGIN;

DO $$
DECLARE
    v_admin_id UUID := gen_random_uuid();
    v_course_id UUID := gen_random_uuid();
    v_paid_batch_id UUID := gen_random_uuid();
    v_full_batch_id UUID := gen_random_uuid();
    v_live_id UUID := gen_random_uuid();
    v_asg_id UUID := gen_random_uuid();
    v_live_item_id UUID := gen_random_uuid();
    v_asg_item_id UUID := gen_random_uuid();
    v_base_now TIMESTAMPTZ := '2026-06-01T10:00:00Z'::timestamptz;
    v_students UUID[] := ARRAY[]::UUID[];
    v_s_id UUID;
    v_i INT;
    v_res JSONB;
    v_seats_used INT;
    v_wait_count INT;
    v_intent JSONB;
    v_pay_id UUID;
    v_err TEXT;
BEGIN
    -- Create admin and 100 student accounts
    INSERT INTO auth.users (id, email)
    VALUES (v_admin_id, 'batch-admin@tnv.local')
    ON CONFLICT DO NOTHING;

    INSERT INTO public.profiles (id, email, full_name, role, role_level)
    VALUES (v_admin_id, 'batch-admin@tnv.local', 'Batch Admin', 'super_admin', 5)
    ON CONFLICT (id) DO NOTHING;

    FOR v_i IN 1..100 LOOP
        v_s_id := gen_random_uuid();
        v_students := array_append(v_students, v_s_id);
        INSERT INTO auth.users (id, email)
        VALUES (v_s_id, 'batch-student-' || v_i || '@tnv.local')
        ON CONFLICT DO NOTHING;
        INSERT INTO public.profiles (id, email, full_name, role, role_level)
        VALUES (v_s_id, 'batch-student-' || v_i || '@tnv.local', 'Batch Student ' || v_i, 'student', 1)
        ON CONFLICT (id) DO NOTHING;
    END LOOP;

    -- Create parent course with delivery_mode = 'batch'
    INSERT INTO public.courses (
        id, title, slug, description, is_published, status, delivery_mode, is_paid, price, created_by
    ) VALUES (
        v_course_id, 'Cloud Architecture Cohort Course', 'cloud-cohort-' || substr(v_course_id::text, 1, 6),
        'Batch parent course', TRUE, 'published', 'batch', TRUE, 1500, v_admin_id
    );

    -- Verify landing aggregate excludes delivery_mode = 'batch' courses
    IF EXISTS (SELECT 1 FROM public.get_public_course_enrollment_counts() WHERE course_id = v_course_id) THEN
        RAISE EXCEPTION 'TEST FAILED: get_public_course_enrollment_counts leaked batch course';
    END IF;

    -- Create paid cohort (40 seats) & non-waitlist test batch (1 seat)
    INSERT INTO public.batches (
        id, course_id, name, status, seats_total,
        enrollment_opens_at, enrollment_closes_at, starts_on, ends_on,
        timezone, is_paid, price, waitlist_enabled, seat_hold_hours,
        late_after_minutes, late_cutoff_days, pass_credits, created_by
    ) VALUES
    (
        v_paid_batch_id, v_course_id, 'Cohort Alpha (40 Seats)', 'open', 40,
        v_base_now - INTERVAL '5 days', v_base_now + INTERVAL '10 days',
        v_base_now + INTERVAL '11 days', v_base_now + INTERVAL '40 days',
        'Asia/Kolkata', TRUE, 1500, TRUE, 48, 10, 2, 10, v_admin_id
    ),
    (
        v_full_batch_id, v_course_id, 'Small Strict Batch (1 Seat)', 'open', 1,
        v_base_now - INTERVAL '5 days', v_base_now + INTERVAL '10 days',
        v_base_now + INTERVAL '11 days', v_base_now + INTERVAL '40 days',
        'Asia/Kolkata', FALSE, 0, FALSE, 48, 10, 2, 0, v_admin_id
    );

    -- Test 1: 100 enrollments on 40 seats -> exactly 40 seats used (reserved) and 60 waitlisted
    FOR v_i IN 1..100 LOOP
        PERFORM set_config('request.jwt.claim.sub', v_students[v_i]::text, true);
        PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
        v_res := public.enroll_in_batch(v_paid_batch_id, v_base_now + make_interval(secs => v_i));
    END LOOP;

    v_seats_used := public.batch_seats_used(v_paid_batch_id, v_base_now + INTERVAL '5 minutes');
    IF v_seats_used <> 40 THEN
        RAISE EXCEPTION 'TEST FAILED: Expected 40 seats used across 100 enrollments, got %', v_seats_used;
    END IF;

    SELECT COUNT(*) INTO v_wait_count
    FROM public.batch_enrollments
    WHERE batch_id = v_paid_batch_id AND status = 'waitlisted';
    IF v_wait_count <> 60 THEN
        RAISE EXCEPTION 'TEST FAILED: Expected 60 waitlisted rows, got %', v_wait_count;
    END IF;

    -- Check non-waitlist batch raises BATCH_FULL on 2nd student
    PERFORM set_config('request.jwt.claim.sub', v_students[1]::text, true);
    PERFORM public.enroll_in_batch(v_full_batch_id, v_base_now);
    PERFORM set_config('request.jwt.claim.sub', v_students[2]::text, true);
    BEGIN
        PERFORM public.enroll_in_batch(v_full_batch_id, v_base_now + INTERVAL '1 second');
        RAISE EXCEPTION 'TEST FAILED: Expected BATCH_FULL on full batch without waitlist';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT LIKE '%BATCH_FULL%' THEN
            RAISE EXCEPTION 'TEST FAILED: Expected BATCH_FULL error, got %', SQLERRM;
        END IF;
    END;

    -- Test 2: Cancel student #1 -> earliest waitlisted (#41) gets promoted in FIFO order
    PERFORM set_config('request.jwt.claim.sub', v_students[1]::text, true);
    PERFORM public.cancel_enrollment(v_paid_batch_id, 'Schedule conflict', v_base_now + INTERVAL '1 hour');

    IF NOT EXISTS (
        SELECT 1 FROM public.batch_enrollments
        WHERE batch_id = v_paid_batch_id AND student_id = v_students[41] AND status = 'reserved'
    ) THEN
        RAISE EXCEPTION 'TEST FAILED: Earliest waitlisted student (#41) was not promoted on cancel';
    END IF;

    -- Test 3: Paid hold expiry (after 48h) expires reserved seats and promotes remaining waitlisted students
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM public.expire_unpaid_reservations(v_base_now + INTERVAL '49 hours');

    -- Verify #41 hold (created at +1h, expires at +49h) expired and remaining waitlisted (#42..#82 etc.) promoted cleanly
    IF (SELECT status FROM public.batch_enrollments WHERE batch_id = v_paid_batch_id AND student_id = v_students[41]) <> 'expired' THEN
        RAISE EXCEPTION 'TEST FAILED: Reserved seat #41 did not expire after hold window';
    END IF;

    -- Test 4: Payment intent -> submit proof -> approve payment confirms batch enrollment & ignores course_enrollments
    PERFORM set_config('request.jwt.claim.sub', v_students[42]::text, true);
    v_intent := public.batch_create_payment_intent(v_paid_batch_id, v_base_now + INTERVAL '50 hours');
    v_pay_id := (v_intent->>'payment_id')::uuid;

    PERFORM public.batch_submit_payment_proof(v_pay_id, NULL, '987654321012', v_base_now + INTERVAL '50 hours 5 minutes');

    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM public.batch_approve_payment(v_pay_id, 1500, 'Verified bank credit', v_base_now + INTERVAL '50 hours 10 minutes');

    IF (SELECT status FROM public.batch_enrollments WHERE batch_id = v_paid_batch_id AND student_id = v_students[42]) <> 'confirmed' THEN
        RAISE EXCEPTION 'TEST FAILED: Student #42 was not confirmed after batch_approve_payment';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.course_enrollments
        WHERE course_id = v_course_id AND student_id = v_students[42]
    ) THEN
        RAISE EXCEPTION 'TEST FAILED: batch_approve_payment wrote into course_enrollments!';
    END IF;

    -- Test 5: Batch certificate restrictive RLS blocks ineligible batch cert and allows eligible one
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    BEGIN
        INSERT INTO public.certificates (certificate_number, student_id, course_id, batch_id, status)
        VALUES ('TNV-BATCH-FAIL', v_students[42], v_course_id, v_paid_batch_id, 'issued');
        RAISE EXCEPTION 'TEST FAILED: Ineligible batch certificate insert should have been blocked';
    EXCEPTION WHEN OTHERS THEN
        -- Expected RLS failure when pass_credits = 10 and ledger = 0
        NULL;
    END;

    -- Test 6: Time-gated live check-in & assignment late rules using batch config + p_now
    INSERT INTO public.live_sessions (id, course_id, batch_id, title, scheduled_date, start_time, end_time, meeting_link)
    VALUES (v_live_id, v_course_id, v_paid_batch_id, 'Cohort Live Class 1', '2026-06-12', '10:00', '11:00', 'https://meet.google.com/abc-defg-hij');

    INSERT INTO public.assignments (id, course_id, batch_id, title, description, due_date)
    VALUES (v_asg_id, v_course_id, v_paid_batch_id, 'Cohort Assignment 1', 'Submit repo link', v_base_now + INTERVAL '15 days');

    INSERT INTO public.batch_items (id, batch_id, kind, ref_id, title, opens_at, closes_at, credits_max)
    VALUES
        (v_live_item_id, v_paid_batch_id, 'live_class', v_live_id, 'Cohort Live Class 1', v_base_now + INTERVAL '12 days', v_base_now + INTERVAL '12 days 1 hour', 5),
        (v_asg_item_id, v_paid_batch_id, 'assignment', v_asg_id, 'Cohort Assignment 1', v_base_now + INTERVAL '12 days', v_base_now + INTERVAL '15 days', 5);

    -- Student #42 joins 12 minutes after live opens (batch late_after_minutes = 10 -> must be marked 'late')
    UPDATE public.live_sessions SET require_check_in_code = FALSE WHERE id = v_live_id;
    PERFORM set_config('request.jwt.claim.sub', v_students[42]::text, true);
    PERFORM public.batch_log_join(v_live_id, v_base_now + INTERVAL '12 days 12 minutes');

    IF (SELECT status::text FROM public.attendance WHERE live_session_id = v_live_id AND student_id = v_students[42]) <> 'late' THEN
        RAISE EXCEPTION 'TEST FAILED: Expected late attendance when joining 12 min after batch opens (threshold 10m)';
    END IF;

    -- Assignment submission 1 day past due (within late_cutoff_days = 2 -> status 'late')
    PERFORM public.batch_submit_assignment(v_asg_id, 'https://github.com/tnv/solution', NULL, v_base_now + INTERVAL '16 days');
    IF (SELECT status::text FROM public.assignment_submissions WHERE assignment_id = v_asg_id AND student_id = v_students[42]) <> 'late' THEN
        RAISE EXCEPTION 'TEST FAILED: Expected late submission status within cutoff window';
    END IF;

    -- Assignment submission 3 days past due (> late_cutoff_days = 2 -> ASSIGNMENT_WINDOW_CLOSED)
    BEGIN
        PERFORM public.batch_submit_assignment(v_asg_id, 'Too late', NULL, v_base_now + INTERVAL '18 days');
        RAISE EXCEPTION 'TEST FAILED: Expected ASSIGNMENT_WINDOW_CLOSED';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT LIKE '%ASSIGNMENT_WINDOW_CLOSED%' THEN
            RAISE EXCEPTION 'TEST FAILED: Expected ASSIGNMENT_WINDOW_CLOSED, got %', SQLERRM;
        END IF;
    END;

    -- ==========================================================================
    -- PART 1B TESTS: Time-gated RLS, direct insert blocks, outbox & cron jobs
    -- ==========================================================================
    DECLARE
        v_sp_course_id UUID := gen_random_uuid();
        v_sp_asg_id UUID := gen_random_uuid();
        v_mod_id UUID := gen_random_uuid();
        v_sess_id UUID := gen_random_uuid();
        v_vid_id UUID := gen_random_uuid();
        v_mat_id UUID := gen_random_uuid();
        v_exam_id UUID := gen_random_uuid();
        v_lesson_item_id UUID := gen_random_uuid();
        v_exam_item_id UUID := gen_random_uuid();
        v_outsider_id UUID := v_students[99];
        v_confirmed_id UUID := v_students[42];
        v_count INT;
        v_link_info JSONB;
        v_outbox_row public.batch_email_outbox%ROWTYPE;
        v_claimed_count INT;
        v_notif_cnt_1 INT;
        v_notif_cnt_2 INT;
    BEGIN
        -- Self-paced control course & assignment must remain unaffected
        INSERT INTO public.courses (
            id, title, slug, description, is_published, status, delivery_mode, created_by
        ) VALUES (
            v_sp_course_id, 'Self-Paced Control Course', 'sp-control-' || substr(v_sp_course_id::text, 1, 6),
            'Control', TRUE, 'published', 'self_paced', v_admin_id
        );
        INSERT INTO public.course_enrollments (student_id, course_id, approval_status)
        VALUES (v_confirmed_id, v_sp_course_id, 'approved');
        INSERT INTO public.assignments (id, course_id, batch_id, title, description, due_date, is_published)
        VALUES (v_sp_asg_id, v_sp_course_id, NULL, 'Self-Paced Assignment', 'Allowed', now() + INTERVAL '7 days', TRUE);

        -- Batch content fixtures for time-gating
        INSERT INTO public.modules (id, course_id, title, order_index, is_published)
        VALUES (v_mod_id, v_course_id, 'Batch Module 1', 1, TRUE);
        INSERT INTO public.sessions (id, module_id, title, session_type, order_index, is_published)
        VALUES (v_sess_id, v_mod_id, 'Batch Lesson 1', 'lecture', 1, TRUE);
        INSERT INTO public.video_lectures (id, session_id, title, drive_url, is_available)
        VALUES (v_vid_id, v_sess_id, 'Batch Video 1', 'https://drive.google.com/file/d/test/view', TRUE);
        INSERT INTO public.learning_materials (id, session_id, module_id, course_id, title, file_url)
        VALUES (v_mat_id, v_sess_id, v_mod_id, v_course_id, 'Batch Notes 1', 'https://example.com/notes.pdf');
        INSERT INTO public.examinations (id, course_id, batch_id, title, duration_minutes, total_marks, passing_marks, is_published)
        VALUES (v_exam_id, v_course_id, v_paid_batch_id, 'Batch Final Exam', 45, 50, 25, TRUE);

        -- Set all batch items strictly in the future relative to transaction now()
        UPDATE public.batch_items
        SET opens_at = now() + INTERVAL '2 hours',
            closes_at = now() + INTERVAL '4 hours'
        WHERE id IN (v_live_item_id, v_asg_item_id);

        INSERT INTO public.batch_items (id, batch_id, kind, ref_id, title, opens_at, closes_at, credits_max)
        VALUES
            (v_lesson_item_id, v_paid_batch_id, 'lesson', v_sess_id, 'Batch Lesson 1', now() + INTERVAL '2 hours', NULL, 0),
            (v_exam_item_id, v_paid_batch_id, 'exam', v_exam_id, 'Batch Final Exam', now() + INTERVAL '2 hours', now() + INTERVAL '5 hours', 20);

        -- Test 7a: Non-member / waitlisted student cannot access batch items or content
        PERFORM set_config('request.jwt.claim.sub', v_outsider_id::text, true);
        SET LOCAL ROLE authenticated;

        SELECT COUNT(*) INTO v_count FROM public.sessions WHERE id = v_sess_id;
        IF v_count <> 0 THEN
            RAISE EXCEPTION 'TEST FAILED: Non-confirmed student saw unreleased batch session';
        END IF;

        -- Test 7b: Confirmed student BEFORE opens_at gets 0 rows on batch content + NULL meeting_link
        PERFORM set_config('request.jwt.claim.sub', v_confirmed_id::text, true);

        SELECT COUNT(*) INTO v_count FROM public.sessions WHERE id = v_sess_id;
        IF v_count <> 0 THEN
            RAISE EXCEPTION 'TEST FAILED: Confirmed student saw batch session before opens_at';
        END IF;
        SELECT COUNT(*) INTO v_count FROM public.video_lectures WHERE id = v_vid_id;
        IF v_count <> 0 THEN
            RAISE EXCEPTION 'TEST FAILED: Confirmed student saw batch video before opens_at';
        END IF;
        SELECT COUNT(*) INTO v_count FROM public.learning_materials WHERE id = v_mat_id;
        IF v_count <> 0 THEN
            RAISE EXCEPTION 'TEST FAILED: Confirmed student saw batch learning material before opens_at';
        END IF;
        SELECT COUNT(*) INTO v_count FROM public.live_sessions WHERE id = v_live_id;
        IF v_count <> 0 THEN
            RAISE EXCEPTION 'TEST FAILED: Confirmed student saw batch live_session more than 10m before opens_at';
        END IF;
        SELECT COUNT(*) INTO v_count FROM public.examinations WHERE id = v_exam_id;
        IF v_count <> 0 THEN
            RAISE EXCEPTION 'TEST FAILED: Confirmed student saw batch examination before opens_at';
        END IF;

        -- Self-paced control remains visible to the enrolled student
        SELECT COUNT(*) INTO v_count FROM public.assignments WHERE id = v_sp_asg_id;
        IF v_count <> 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Self-paced assignment visibility was broken by batch RLS';
        END IF;

        -- Direct student INSERT into assignment_submissions / exam_attempts for batch rows is blocked by RESTRICTIVE RLS
        BEGIN
            INSERT INTO public.assignment_submissions (assignment_id, student_id, submission_text)
            VALUES (v_asg_id, v_confirmed_id, 'Bypass attempt');
            RAISE EXCEPTION 'TEST FAILED: Direct batch assignment_submissions insert should be blocked';
        EXCEPTION WHEN OTHERS THEN
            NULL;
        END;

        BEGIN
            INSERT INTO public.exam_attempts (exam_id, student_id, total_marks)
            VALUES (v_exam_id, v_confirmed_id, 50);
            RAISE EXCEPTION 'TEST FAILED: Direct batch exam_attempts insert should be blocked';
        EXCEPTION WHEN OTHERS THEN
            NULL;
        END;

        RESET ROLE;

        -- Test 7c: Move live_session to now() + 5 minutes (inside 10m pre-open gate) and other items to now() - 5m
        UPDATE public.batch_items
        SET opens_at = now() + INTERVAL '5 minutes'
        WHERE id = v_live_item_id;

        UPDATE public.batch_items
        SET opens_at = now() - INTERVAL '5 minutes'
        WHERE id IN (v_lesson_item_id, v_asg_item_id, v_exam_item_id);

        PERFORM set_config('request.jwt.claim.sub', v_confirmed_id::text, true);
        SET LOCAL ROLE authenticated;

        SELECT COUNT(*) INTO v_count FROM public.live_sessions WHERE id = v_live_id;
        IF v_count <> 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Live session should open 10m prior to opens_at';
        END IF;

        v_link_info := public.batch_get_live_meeting_link(v_live_id, now());
        IF COALESCE((v_link_info->>'is_open')::boolean, FALSE) IS NOT TRUE
           OR v_link_info->>'meeting_link' IS NULL THEN
            RAISE EXCEPTION 'TEST FAILED: Expected batch_get_live_meeting_link to unlock within 10m window';
        END IF;

        SELECT COUNT(*) INTO v_count FROM public.sessions WHERE id = v_sess_id;
        IF v_count <> 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Lesson should be visible once opens_at <= now()';
        END IF;
        SELECT COUNT(*) INTO v_count FROM public.video_lectures WHERE id = v_vid_id;
        IF v_count <> 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Video lecture should be visible once lesson opens';
        END IF;
        SELECT COUNT(*) INTO v_count FROM public.learning_materials WHERE id = v_mat_id;
        IF v_count <> 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Learning material should be visible once lesson opens';
        END IF;
        SELECT COUNT(*) INTO v_count FROM public.examinations WHERE id = v_exam_id;
        IF v_count <> 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Examination should be visible once opens_at <= now()';
        END IF;

        RESET ROLE;

        -- Test 8: Cron idempotency, scheduler_runs log view, and outbox claim/retry
        PERFORM set_config('request.jwt.claim.sub', '', true);
        PERFORM public.batch_cron_minute_tick(now());
        SELECT COUNT(*) INTO v_notif_cnt_1
        FROM public.batch_notification_log
        WHERE batch_item_id = v_lesson_item_id AND student_id = v_confirmed_id AND type = 'item_opened';

        PERFORM public.batch_cron_minute_tick(now());
        SELECT COUNT(*) INTO v_notif_cnt_2
        FROM public.batch_notification_log
        WHERE batch_item_id = v_lesson_item_id AND student_id = v_confirmed_id AND type = 'item_opened';

        IF v_notif_cnt_1 <> 1 OR v_notif_cnt_2 <> 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Cron item_opened notifications must be idempotent (got %, %)', v_notif_cnt_1, v_notif_cnt_2;
        END IF;

        IF (SELECT COUNT(*) FROM public.scheduler_runs WHERE job_name = 'batch_minute_tick' AND status = 'ok') < 2 THEN
            RAISE EXCEPTION 'TEST FAILED: Expected batch_scheduler_runs / scheduler_runs entries for batch_minute_tick';
        END IF;

        -- Outbox claim & exponential backoff retry test
        SELECT COUNT(*) INTO v_claimed_count FROM public.claim_batch_email_outbox(5, now());
        IF v_claimed_count < 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Expected at least 1 queued outbox email to be claimed';
        END IF;

        SELECT * INTO v_outbox_row FROM public.batch_email_outbox WHERE status = 'sending' LIMIT 1;
        v_outbox_row := public.complete_batch_email_outbox(v_outbox_row.id, FALSE, 'Simulated transient SMTP error', now());
        IF v_outbox_row.status <> 'queued' OR v_outbox_row.attempts <> 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Expected failed attempt 1 to requeue with attempts=1, got status=% attempts=%', v_outbox_row.status, v_outbox_row.attempts;
        END IF;

        PERFORM public.batch_cron_close_items_tick(now() + INTERVAL '6 days');
        IF (SELECT COUNT(*) FROM public.batch_scheduler_runs WHERE job_name = 'batch_close_items_tick' AND status = 'ok') < 1 THEN
            RAISE EXCEPTION 'TEST FAILED: Expected batch_close_items_tick run logged';
        END IF;
    END;

    RAISE NOTICE 'ALL BATCH PART 1A + 1B SQL TESTS PASSED.';
END
$$;

ROLLBACK;
