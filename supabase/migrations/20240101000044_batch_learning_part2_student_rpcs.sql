-- ==============================================================================
-- TNV WORKSHOP — BATCH-BASED LEARNING SYSTEM (PHASE 2 — NAVIGATION & STUDENT UX)
-- Migration: 20240101000044_batch_learning_part2_student_rpcs.sql
-- Additive-only:
--   1. Seeds granular batch_* permissions into public.role_permissions
--   2. Adds SECURITY DEFINER student browse, detail, payment, and Batch Home RPCs
--      taking p_now TIMESTAMPTZ DEFAULT now() for deterministic server-clock sync.
-- ==============================================================================

-- 1. Granular Batch Permissions (inherited upward by super_admin and master_admin)
INSERT INTO public.role_permissions (role, permission, description) VALUES
    ('instructor'::public.user_role, 'batches.view', 'View assigned cohort batches, schedules, and student progress'),
    ('instructor'::public.user_role, 'batches.attendance', 'Manage live session check-ins and attendance for assigned batches'),
    ('instructor'::public.user_role, 'batches.credits', 'Review submissions and grade credits for assigned batches'),
    ('admin'::public.user_role, 'batches.view', 'View assigned cohort batches, applicants, and schedules'),
    ('admin'::public.user_role, 'batches.manage', 'Create and edit batches, timelines, and seat capacities for assigned courses'),
    ('admin'::public.user_role, 'batches.attendance', 'Manage attendance and excuse approvals for assigned batches'),
    ('admin'::public.user_role, 'batches.credits', 'Adjust batch credits with audit reason and publish cohort results'),
    ('admin'::public.user_role, 'batches.certificates', 'Issue and manage certificates for completed batches'),
    ('admin'::public.user_role, 'batches.scheduler', 'View batch scheduler health and outbox status')
ON CONFLICT (role, permission) DO NOTHING;

-- 2. Public/Student Browse Catalog RPC (never exposes student rows or unpublished content)
CREATE OR REPLACE FUNCTION public.get_public_batches_catalog(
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
    SELECT COALESCE(jsonb_agg(item ORDER BY item->>'starts_on' ASC), '[]'::jsonb)
    INTO v_rows
    FROM (
        SELECT jsonb_build_object(
            'id', b.id,
            'course_id', b.course_id,
            'name', b.name,
            'status', b.status,
            'seats_total', b.seats_total,
            'seats_used', public.batch_seats_used(b.id, v_ts),
            'waitlist_count', (
                SELECT COUNT(*)::int
                FROM public.batch_enrollments be_w
                WHERE be_w.batch_id = b.id AND be_w.status = 'waitlisted'
            ),
            'enrollment_opens_at', b.enrollment_opens_at,
            'enrollment_closes_at', b.enrollment_closes_at,
            'starts_on', b.starts_on,
            'ends_on', b.ends_on,
            'timezone', b.timezone,
            'mode', b.mode,
            'venue', b.venue,
            'is_paid', b.is_paid,
            'price', COALESCE(b.price, c.price, 0),
            'waitlist_enabled', b.waitlist_enabled,
            'seat_hold_hours', b.seat_hold_hours,
            'requires_approval', b.requires_approval,
            'pass_credits', b.pass_credits,
            'min_attendance_percent', b.min_attendance_percent,
            'late_after_minutes', b.late_after_minutes,
            'late_penalty_percent_per_day', b.late_penalty_percent_per_day,
            'late_cutoff_days', b.late_cutoff_days,
            'class_days_summary', (
                SELECT STRING_AGG(DISTINCT TO_CHAR(bi.opens_at AT TIME ZONE b.timezone, 'Dy'), ', ')
                FROM public.batch_items bi
                WHERE bi.batch_id = b.id AND bi.kind = 'live_class'
            ),
            'typical_time_range', (
                SELECT
                    TO_CHAR(bi_first.opens_at AT TIME ZONE b.timezone, 'HH12:MI AM') ||
                    CASE
                        WHEN bi_first.closes_at IS NOT NULL THEN ' - ' || TO_CHAR(bi_first.closes_at AT TIME ZONE b.timezone, 'HH12:MI AM')
                        ELSE ''
                    END
                FROM public.batch_items bi_first
                WHERE bi_first.batch_id = b.id AND bi_first.kind = 'live_class'
                ORDER BY bi_first.opens_at ASC
                LIMIT 1
            ),
            'module_count', (
                SELECT COUNT(*)::int
                FROM public.modules m
                WHERE m.course_id = b.course_id AND COALESCE(m.is_published, TRUE) = TRUE
            ),
            'course', jsonb_build_object(
                'id', c.id,
                'title', c.title,
                'slug', c.slug,
                'description', c.description,
                'category', c.category,
                'level', c.level,
                'duration', c.duration,
                'duration_hours', c.duration_hours,
                'instructor_name', c.instructor_name,
                'thumbnail_url', c.thumbnail_url,
                'delivery_mode', c.delivery_mode,
                'translations', c.translations
            ),
            'caller_enrollment', CASE
                WHEN v_uid IS NULL THEN NULL
                ELSE (
                    SELECT jsonb_build_object(
                        'id', be.id,
                        'status', be.status,
                        'reserved_until', be.reserved_until,
                        'payment_id', be.payment_id,
                        'joined_at', be.joined_at,
                        'created_at', be.created_at,
                        'waitlist_position', CASE
                            WHEN be.status = 'waitlisted' THEN (
                                SELECT COUNT(*)::int
                                FROM public.batch_enrollments be2
                                WHERE be2.batch_id = b.id
                                  AND be2.status = 'waitlisted'
                                  AND be2.created_at <= be.created_at
                            )
                            ELSE NULL
                        END
                    )
                    FROM public.batch_enrollments be
                    WHERE be.batch_id = b.id AND be.student_id = v_uid
                    LIMIT 1
                )
            END
        ) AS item
        FROM public.batches b
        JOIN public.courses c ON c.id = b.course_id
        WHERE b.status IN ('open', 'running', 'completed')
          AND c.is_published = TRUE
          AND COALESCE(c.status, 'published') = 'published'
    ) sub;

    RETURN v_rows;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_batches_catalog(TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_batches_catalog(TIMESTAMPTZ) TO authenticated;

-- 3. Batch Detail RPC for prospective & enrolled students (safe schedule summary, no hidden links/answers)
CREATE OR REPLACE FUNCTION public.get_batch_detail_for_student(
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
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_course public.courses%ROWTYPE;
    v_seat_summary JSONB;
    v_modules JSONB;
    v_schedule_summary JSONB;
    v_enrollment JSONB;
    v_latest_payment JSONB;
    v_live_cnt INT := 0;
    v_live_each NUMERIC := 0;
    v_asg_cnt INT := 0;
    v_asg_each NUMERIC := 0;
    v_exam_cnt INT := 0;
    v_exam_total NUMERIC := 0;
    v_total_credits NUMERIC := 0;
BEGIN
    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    SELECT * INTO v_course FROM public.courses WHERE id = v_batch.course_id;
    IF v_course.id IS NULL THEN
        RAISE EXCEPTION 'Course not found';
    END IF;

    IF v_batch.status = 'draft' AND NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id)
    ) THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    v_seat_summary := public.get_batch_seat_summary(p_batch_id, v_ts);

    SELECT COALESCE(jsonb_agg(m_obj ORDER BY (m_obj->>'order_index')::int ASC), '[]'::jsonb)
    INTO v_modules
    FROM (
        SELECT jsonb_build_object(
            'id', m.id,
            'title', m.title,
            'description', m.description,
            'order_index', m.order_index,
            'translations', m.translations,
            'session_count', (
                SELECT COUNT(*)::int
                FROM public.sessions s
                WHERE s.module_id = m.id AND COALESCE(s.is_published, TRUE) = TRUE
            )
        ) AS m_obj
        FROM public.modules m
        WHERE m.course_id = v_course.id AND COALESCE(m.is_published, TRUE) = TRUE
    ) mods;

    SELECT COALESCE(jsonb_agg(s_obj ORDER BY (s_obj->>'opens_at') ASC, (s_obj->>'sort_order')::int ASC), '[]'::jsonb)
    INTO v_schedule_summary
    FROM (
        SELECT jsonb_build_object(
            'id', bi.id,
            'kind', bi.kind,
            'title', bi.title,
            'opens_at', bi.opens_at,
            'closes_at', bi.closes_at,
            'credits_max', bi.credits_max,
            'is_mandatory', bi.is_mandatory,
            'sort_order', bi.sort_order
        ) AS s_obj
        FROM public.batch_items bi
        WHERE bi.batch_id = p_batch_id
    ) sched;

    SELECT
        COUNT(*) FILTER (WHERE kind = 'live_class'),
        COALESCE(MAX(credits_max) FILTER (WHERE kind = 'live_class'), 0),
        COUNT(*) FILTER (WHERE kind = 'assignment'),
        COALESCE(MAX(credits_max) FILTER (WHERE kind = 'assignment'), 0),
        COUNT(*) FILTER (WHERE kind = 'exam'),
        COALESCE(SUM(credits_max) FILTER (WHERE kind = 'exam'), 0),
        COALESCE(SUM(credits_max), 0)
    INTO v_live_cnt, v_live_each, v_asg_cnt, v_asg_each, v_exam_cnt, v_exam_total, v_total_credits
    FROM public.batch_items
    WHERE batch_id = p_batch_id;

    IF v_uid IS NOT NULL THEN
        SELECT jsonb_build_object(
            'id', be.id,
            'status', be.status,
            'reserved_until', be.reserved_until,
            'payment_id', be.payment_id,
            'joined_at', be.joined_at,
            'cancelled_at', be.cancelled_at,
            'cancel_reason', be.cancel_reason,
            'created_at', be.created_at,
            'waitlist_position', CASE
                WHEN be.status = 'waitlisted' THEN (
                    SELECT COUNT(*)::int
                    FROM public.batch_enrollments be2
                    WHERE be2.batch_id = p_batch_id
                      AND be2.status = 'waitlisted'
                      AND be2.created_at <= be.created_at
                )
                ELSE NULL
            END
        )
        INTO v_enrollment
        FROM public.batch_enrollments be
        WHERE be.batch_id = p_batch_id AND be.student_id = v_uid
        LIMIT 1;

        SELECT to_jsonb(p.*)
        INTO v_latest_payment
        FROM public.payments p
        WHERE p.batch_id = p_batch_id AND p.student_id = v_uid
        ORDER BY p.created_at DESC
        LIMIT 1;
    END IF;

    RETURN jsonb_build_object(
        'server_time', v_ts,
        'batch', to_jsonb(v_batch),
        'course', jsonb_build_object(
            'id', v_course.id,
            'title', v_course.title,
            'slug', v_course.slug,
            'description', v_course.description,
            'what_you_will_learn', v_course.what_you_will_learn,
            'category', v_course.category,
            'level', v_course.level,
            'duration', v_course.duration,
            'duration_hours', v_course.duration_hours,
            'instructor_name', v_course.instructor_name,
            'thumbnail_url', v_course.thumbnail_url,
            'delivery_mode', v_course.delivery_mode,
            'translations', v_course.translations
        ),
        'seat_summary', v_seat_summary,
        'modules', v_modules,
        'schedule_summary', v_schedule_summary,
        'credit_rules', jsonb_build_object(
            'live_class_count', v_live_cnt,
            'live_class_credits_each', v_live_each,
            'assignment_count', v_asg_cnt,
            'assignment_credits_each', v_asg_each,
            'exam_count', v_exam_cnt,
            'exam_credits_total', v_exam_total,
            'total_possible_credits', v_total_credits,
            'pass_credits', v_batch.pass_credits,
            'min_attendance_percent', v_batch.min_attendance_percent,
            'late_after_minutes', v_batch.late_after_minutes,
            'late_penalty_percent_per_day', v_batch.late_penalty_percent_per_day,
            'late_cutoff_days', v_batch.late_cutoff_days
        ),
        'enrollment', v_enrollment,
        'latest_payment', v_latest_payment
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_batch_detail_for_student(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_batch_detail_for_student(UUID, TIMESTAMPTZ) TO authenticated;

-- 4. Confirmed Student Batch Home RPC (strictly obeys p_now gating + caller ownership)
CREATE OR REPLACE FUNCTION public.get_student_batch_home(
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
    v_uid UUID := auth.uid();
    v_ts TIMESTAMPTZ := COALESCE(p_now, timezone('utc'::text, now()));
    v_batch public.batches%ROWTYPE;
    v_course public.courses%ROWTYPE;
    v_enrollment public.batch_enrollments%ROWTYPE;
    v_is_staff BOOLEAN := FALSE;
    v_items JSONB;
    v_lessons JSONB;
    v_attendance JSONB;
    v_credits JSONB;
    v_excuses JSONB;
    v_cert JSONB;
    v_elig JSONB;
    v_earned NUMERIC := 0;
    v_max_non_excused NUMERIC := 0;
    v_total_item_max NUMERIC := 0;
    v_live_total INT := 0;
    v_live_attended INT := 0;
    v_att_pct NUMERIC := 100;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id;
    IF v_batch.id IS NULL THEN
        RAISE EXCEPTION 'Batch not found';
    END IF;

    SELECT * INTO v_course FROM public.courses WHERE id = v_batch.course_id;
    v_is_staff := public.is_super_admin()
        OR public.is_assigned_admin(v_batch.course_id)
        OR public.is_assigned_instructor(v_batch.course_id);

    SELECT * INTO v_enrollment
    FROM public.batch_enrollments
    WHERE batch_id = p_batch_id AND student_id = v_uid
    LIMIT 1;

    IF NOT v_is_staff AND NOT public.is_batch_member(p_batch_id, v_uid) THEN
        RAISE EXCEPTION 'Forbidden: Confirmed batch membership required to view Batch Home';
    END IF;

    SELECT COALESCE(jsonb_agg(item_obj ORDER BY (item_obj->>'opens_at') ASC, (item_obj->>'sort_order')::int ASC), '[]'::jsonb)
    INTO v_items
    FROM (
        SELECT
            bi.id,
            bi.batch_id,
            bi.kind,
            bi.ref_id,
            bi.title,
            bi.opens_at,
            bi.closes_at,
            bi.credits_max,
            bi.is_mandatory,
            bi.sort_order,
            CASE
                WHEN v_is_staff THEN TRUE
                WHEN bi.kind = 'lesson' THEN public.batch_can_access_lesson(bi.ref_id, v_uid, v_ts)
                WHEN bi.kind = 'live_class' THEN public.batch_can_access_live_session(bi.ref_id, v_uid, v_ts)
                WHEN bi.kind = 'assignment' THEN public.batch_can_access_assignment(bi.ref_id, v_uid, v_ts)
                WHEN bi.kind = 'exam' THEN public.batch_can_access_exam(bi.ref_id, v_uid, v_ts)
                ELSE (bi.opens_at <= v_ts)
            END AS is_open,
            CASE
                WHEN bi.kind = 'live_class' THEN (bi.opens_at - INTERVAL '10 minutes')
                ELSE bi.opens_at
            END AS effective_opens_at
        FROM public.batch_items bi
        WHERE bi.batch_id = p_batch_id
    ) raw_bi
    CROSS JOIN LATERAL (
        SELECT jsonb_build_object(
            'id', raw_bi.id,
            'batch_id', raw_bi.batch_id,
            'kind', raw_bi.kind,
            'ref_id', raw_bi.ref_id,
            'title', raw_bi.title,
            'opens_at', raw_bi.opens_at,
            'effective_opens_at', raw_bi.effective_opens_at,
            'closes_at', raw_bi.closes_at,
            'credits_max', raw_bi.credits_max,
            'is_mandatory', raw_bi.is_mandatory,
            'sort_order', raw_bi.sort_order,
            'is_open', raw_bi.is_open,
            'is_closed', (raw_bi.closes_at IS NOT NULL AND v_ts > raw_bi.closes_at),
            'is_before_open', (v_ts < raw_bi.effective_opens_at),
            'credits_awarded', (
                SELECT l.credits_awarded FROM public.batch_credit_ledger l
                WHERE l.batch_item_id = raw_bi.id AND l.student_id = v_uid
            ),
            'credit_reason', (
                SELECT l.reason FROM public.batch_credit_ledger l
                WHERE l.batch_item_id = raw_bi.id AND l.student_id = v_uid
            ),
            'live_session', CASE
                WHEN raw_bi.kind = 'live_class' THEN (
                    SELECT jsonb_build_object(
                        'id', ls.id,
                        'title', ls.title,
                        'scheduled_date', ls.scheduled_date,
                        'start_time', ls.start_time,
                        'end_time', ls.end_time,
                        'require_check_in_code', ls.require_check_in_code,
                        'meeting_link', CASE WHEN raw_bi.is_open THEN ls.meeting_link ELSE NULL END,
                        'attendance_status', (
                            SELECT a.status FROM public.attendance a
                            WHERE a.live_session_id = ls.id AND a.student_id = v_uid
                            LIMIT 1
                        )
                    )
                    FROM public.live_sessions ls WHERE ls.id = raw_bi.ref_id
                )
                ELSE NULL
            END,
            'assignment', CASE
                WHEN raw_bi.kind = 'assignment' THEN (
                    SELECT jsonb_build_object(
                        'id', a.id,
                        'title', a.title,
                        'description', CASE WHEN raw_bi.is_open THEN a.description ELSE NULL END,
                        'max_marks', a.max_marks,
                        'submission_status', (
                            SELECT sub.status FROM public.assignment_submissions sub
                            WHERE sub.assignment_id = a.id AND sub.student_id = v_uid
                            LIMIT 1
                        ),
                        'marks_obtained', (
                            SELECT sub.marks_obtained FROM public.assignment_submissions sub
                            WHERE sub.assignment_id = a.id AND sub.student_id = v_uid
                            LIMIT 1
                        )
                    )
                    FROM public.assignments a WHERE a.id = raw_bi.ref_id
                )
                ELSE NULL
            END,
            'exam', CASE
                WHEN raw_bi.kind = 'exam' THEN (
                    SELECT jsonb_build_object(
                        'id', e.id,
                        'title', e.title,
                        'description', CASE WHEN raw_bi.is_open THEN e.description ELSE NULL END,
                        'duration_minutes', e.duration_minutes,
                        'total_marks', e.total_marks,
                        'passing_marks', e.passing_marks,
                        'attempt_status', (
                            SELECT ea.status FROM public.exam_attempts ea
                            WHERE ea.exam_id = e.id AND ea.student_id = v_uid
                            ORDER BY ea.started_at DESC
                            LIMIT 1
                        ),
                        'attempt_score', (
                            SELECT ea.score FROM public.exam_attempts ea
                            WHERE ea.exam_id = e.id AND ea.student_id = v_uid
                            ORDER BY ea.started_at DESC
                            LIMIT 1
                        ),
                        'attempt_passed', (
                            SELECT ea.is_passed FROM public.exam_attempts ea
                            WHERE ea.exam_id = e.id AND ea.student_id = v_uid
                            ORDER BY ea.started_at DESC
                            LIMIT 1
                        )
                    )
                    FROM public.examinations e WHERE e.id = raw_bi.ref_id
                )
                ELSE NULL
            END
        ) AS item_obj
    );

    -- Gated lesson videos and materials (strictly hidden until lesson batch_item opens)
    SELECT COALESCE(jsonb_agg(l_obj ORDER BY (l_obj->>'opens_at') ASC), '[]'::jsonb)
    INTO v_lessons
    FROM (
        SELECT jsonb_build_object(
            'batch_item_id', bi.id,
            'session_id', s.id,
            'module_id', s.module_id,
            'module_title', m.title,
            'title', s.title,
            'opens_at', bi.opens_at,
            'is_open', (v_is_staff OR public.batch_can_access_lesson(s.id, v_uid, v_ts)),
            'videos', CASE
                WHEN (v_is_staff OR public.batch_can_access_lesson(s.id, v_uid, v_ts)) THEN COALESCE((
                    SELECT jsonb_agg(jsonb_build_object(
                        'id', vl.id, 'title', vl.title, 'drive_url', vl.drive_url, 'duration_minutes', vl.duration_minutes
                    ))
                    FROM public.video_lectures vl
                    WHERE vl.session_id = s.id AND vl.is_available = TRUE
                ), '[]'::jsonb)
                ELSE '[]'::jsonb
            END,
            'materials', CASE
                WHEN (v_is_staff OR public.batch_can_access_lesson(s.id, v_uid, v_ts)) THEN COALESCE((
                    SELECT jsonb_agg(jsonb_build_object(
                        'id', lm.id, 'title', lm.title, 'file_url', lm.file_url, 'external_link', lm.external_link, 'file_type', lm.file_type
                    ))
                    FROM public.learning_materials lm
                    WHERE lm.session_id = s.id
                ), '[]'::jsonb)
                ELSE '[]'::jsonb
            END
        ) AS l_obj
        FROM public.batch_items bi
        JOIN public.sessions s ON s.id = bi.ref_id
        JOIN public.modules m ON m.id = s.module_id
        WHERE bi.batch_id = p_batch_id AND bi.kind = 'lesson'
    ) lessons_sub;

    SELECT COALESCE(jsonb_agg(to_jsonb(a.*) ORDER BY a.created_at DESC), '[]'::jsonb)
    INTO v_attendance
    FROM public.attendance a
    JOIN public.live_sessions ls ON ls.id = a.live_session_id
    WHERE ls.batch_id = p_batch_id AND a.student_id = v_uid;

    SELECT COALESCE(jsonb_agg(to_jsonb(l.*) ORDER BY l.updated_at DESC), '[]'::jsonb)
    INTO v_credits
    FROM public.batch_credit_ledger l
    WHERE l.batch_id = p_batch_id AND l.student_id = v_uid;

    SELECT COALESCE(jsonb_agg(to_jsonb(er.*) ORDER BY er.created_at DESC), '[]'::jsonb)
    INTO v_excuses
    FROM public.batch_excuse_requests er
    WHERE er.batch_id = p_batch_id AND er.student_id = v_uid;

    SELECT to_jsonb(c.*)
    INTO v_cert
    FROM public.certificates c
    WHERE c.batch_id = p_batch_id AND c.student_id = v_uid AND c.status = 'issued'
    ORDER BY c.issue_date DESC
    LIMIT 1;

    -- Credits summary (excluding excused from max, respecting results_published_at)
    SELECT
        COALESCE(SUM(credits_awarded), 0),
        COALESCE(SUM(CASE WHEN reason = 'excused' THEN 0 ELSE credits_max END), 0)
    INTO v_earned, v_max_non_excused
    FROM public.batch_credit_ledger
    WHERE batch_id = p_batch_id AND student_id = v_uid;

    SELECT COALESCE(SUM(bi.credits_max), 0)
    INTO v_total_item_max
    FROM public.batch_items bi
    WHERE bi.batch_id = p_batch_id
      AND NOT EXISTS (
          SELECT 1 FROM public.batch_credit_ledger l
          WHERE l.batch_item_id = bi.id AND l.student_id = v_uid AND l.reason = 'excused'
      );

    SELECT
        COUNT(*) FILTER (WHERE bi.kind = 'live_class'),
        COUNT(*) FILTER (WHERE bi.kind = 'live_class' AND EXISTS (
            SELECT 1 FROM public.attendance a
            WHERE a.live_session_id = bi.ref_id
              AND a.student_id = v_uid
              AND a.status IN ('present', 'late', 'excused')
        ))
    INTO v_live_total, v_live_attended
    FROM public.batch_items bi
    WHERE bi.batch_id = p_batch_id;

    IF v_live_total > 0 THEN
        v_att_pct := ROUND((v_live_attended::numeric / v_live_total::numeric) * 100, 1);
    END IF;

    BEGIN
        v_elig := public.batch_is_certificate_eligible(p_batch_id, v_uid);
    EXCEPTION WHEN OTHERS THEN
        v_elig := jsonb_build_object('eligible', FALSE);
    END;

    RETURN jsonb_build_object(
        'server_time', v_ts,
        'batch', to_jsonb(v_batch),
        'course', jsonb_build_object(
            'id', v_course.id,
            'title', v_course.title,
            'slug', v_course.slug,
            'description', v_course.description,
            'instructor_name', v_course.instructor_name,
            'thumbnail_url', v_course.thumbnail_url,
            'place', v_course.place,
            'certificate_template_id', v_course.certificate_template_id,
            'translations', v_course.translations
        ),
        'enrollment', to_jsonb(v_enrollment),
        'items', v_items,
        'lessons', v_lessons,
        'attendance', v_attendance,
        'credit_ledger', v_credits,
        'excuse_requests', v_excuses,
        'credit_summary', jsonb_build_object(
            'earned', v_earned,
            'effective_max', GREATEST(v_total_item_max, v_max_non_excused),
            'pass_credits', v_batch.pass_credits,
            'attendance_percent', v_att_pct,
            'live_attended', v_live_attended,
            'live_total', v_live_total,
            'results_published', (v_batch.results_published_at IS NOT NULL)
        ),
        'certificate', v_cert,
        'eligibility', v_elig
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_student_batch_home(UUID, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_batch_home(UUID, TIMESTAMPTZ) TO authenticated;
