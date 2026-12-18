-- ==============================================================================
-- Migration: 20240101000029_fix_live_sessions_rls_and_rpcs.sql
-- Purpose  : Fix Live Sessions create/edit/join/end failures & tighten RLS
-- Fixes:
--   1. Add live_sessions.ended_at column for explicit early session termination.
--   2. Fix notify_enrolled_on_live_session() using invalid enum value 'live_session'
--      (notification_type only accepts info/success/warning/alert) and firing on
--      internal check-in code updates.
--   3. Fix log_live_session_join() & submit_live_session_check_in() referencing
--      nonexistent table public.enrollments -> use course_enrollments /
--      has_approved_course_access(course_id), and block joining ended sessions.
--   4. Add end_live_session(p_session_id) SECURITY DEFINER RPC.
--   5. Restrict student SELECT RLS on live_sessions to courses the student has
--      approved access to (instead of exposing all courses' Meet links).
-- Safe to re-run: Uses IF NOT EXISTS, DROP POLICY IF EXISTS, CREATE OR REPLACE
-- ==============================================================================

-- 1. Add ended_at column for explicit session end
ALTER TABLE public.live_sessions
    ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ;

-- 2. Fix Live Session notification trigger (valid enum 'info' + scoped columns)
CREATE OR REPLACE FUNCTION public.notify_enrolled_on_live_session()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_enr RECORD;
    v_action TEXT;
    v_course_title TEXT;
BEGIN
    IF NEW.course_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Do not spam students when only check_in_code / code_expires_at / require_check_in_code change
    IF TG_OP = 'UPDATE'
       AND OLD.title IS NOT DISTINCT FROM NEW.title
       AND OLD.scheduled_date IS NOT DISTINCT FROM NEW.scheduled_date
       AND OLD.start_time IS NOT DISTINCT FROM NEW.start_time
       AND OLD.end_time IS NOT DISTINCT FROM NEW.end_time
       AND OLD.meeting_link IS NOT DISTINCT FROM NEW.meeting_link
       AND OLD.platform IS NOT DISTINCT FROM NEW.platform
       AND OLD.is_published IS NOT DISTINCT FROM NEW.is_published
       AND OLD.ended_at IS NOT DISTINCT FROM NEW.ended_at THEN
        RETURN NEW;
    END IF;

    SELECT title INTO v_course_title FROM public.courses WHERE id = NEW.course_id;

    IF TG_OP = 'INSERT' THEN
        v_action := 'Live Session Scheduled';
    ELSIF NEW.ended_at IS NOT NULL AND OLD.ended_at IS NULL THEN
        v_action := 'Live Session Ended';
    ELSE
        v_action := 'Live Session Updated';
    END IF;

    IF COALESCE(NEW.is_published, TRUE) = TRUE THEN
        FOR v_enr IN
            SELECT DISTINCT ce.student_id
            FROM public.course_enrollments ce
            WHERE ce.course_id = NEW.course_id
              AND (ce.status IN ('active', 'approved', 'completed', 'enrolled') OR ce.status IS NULL)
        LOOP
            INSERT INTO public.notifications (
                user_id,
                title,
                message,
                type,
                link_url,
                is_read,
                created_at
            )
            VALUES (
                v_enr.student_id,
                v_action,
                v_action || ': ' || NEW.title ||
                  CASE WHEN v_course_title IS NOT NULL THEN ' (' || v_course_title || ')' ELSE '' END,
                'info'::public.notification_type,
                '/student/live-sessions',
                FALSE,
                timezone('utc'::text, now())
            );
        END LOOP;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_live_session_notify_enrolled ON public.live_sessions;
CREATE TRIGGER trg_live_session_notify_enrolled
    AFTER INSERT OR UPDATE OF title, scheduled_date, start_time, end_time, meeting_link, platform, is_published, ended_at
    ON public.live_sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_enrolled_on_live_session();

-- 3. Staff RPC: Explicitly end a live session without deleting attendance records
CREATE OR REPLACE FUNCTION public.end_live_session(p_session_id UUID)
RETURNS SETOF public.live_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ls public.live_sessions%ROWTYPE;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_local_now TIME;
    v_local_date DATE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_ls
    FROM public.live_sessions
    WHERE id = p_session_id;

    IF v_ls.id IS NULL THEN
        RAISE EXCEPTION 'Live session not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_ls.course_id)
        OR public.is_assigned_instructor(v_ls.course_id)
    ) THEN
        RAISE EXCEPTION 'Not authorized to end this live session';
    END IF;

    v_local_date := (v_now AT TIME ZONE 'Asia/Kolkata')::DATE;
    v_local_now := (v_now AT TIME ZONE 'Asia/Kolkata')::TIME;

    UPDATE public.live_sessions
    SET ended_at = COALESCE(ended_at, v_now),
        end_time = CASE
            WHEN scheduled_date = v_local_date
             AND v_local_now > start_time
             AND v_local_now < end_time
            THEN v_local_now
            ELSE end_time
        END,
        code_expires_at = CASE
            WHEN code_expires_at IS NOT NULL AND code_expires_at > v_now THEN v_now
            ELSE code_expires_at
        END
    WHERE id = p_session_id;

    RETURN QUERY
    SELECT * FROM public.live_sessions WHERE id = p_session_id;
END;
$$;

-- 4. Fix log_live_session_join: query course_enrollments / has_approved_course_access (not nonexistent public.enrollments)
CREATE OR REPLACE FUNCTION public.log_live_session_join(p_session_id UUID)
RETURNS TABLE (
    status public.attendance_status,
    method TEXT,
    joined_at TIMESTAMPTZ,
    checked_in_at TIMESTAMPTZ,
    require_check_in_code BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ls RECORD;
    v_win RECORD;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_existing RECORD;
    v_new_status public.attendance_status;
    v_new_method TEXT;
    v_new_joined TIMESTAMPTZ;
    v_new_checked TIMESTAMPTZ;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_ls
    FROM public.live_sessions ls
    WHERE ls.id = p_session_id;

    IF v_ls.id IS NULL THEN
        RAISE EXCEPTION 'Live session not found';
    END IF;

    IF v_ls.ended_at IS NOT NULL THEN
        RAISE EXCEPTION 'This live session has already ended';
    END IF;

    IF NOT (
        public.has_approved_course_access(v_ls.course_id)
        OR EXISTS (
            SELECT 1 FROM public.course_enrollments ce
            WHERE ce.student_id = v_uid
              AND ce.course_id = v_ls.course_id
              AND (ce.status IN ('active', 'approved', 'completed', 'enrolled') OR ce.status IS NULL)
        )
    ) THEN
        RAISE EXCEPTION 'Only enrolled students with course access can join this session';
    END IF;

    SELECT * INTO v_win
    FROM public._live_session_window(v_ls.scheduled_date, v_ls.start_time, v_ls.end_time);

    SELECT a.* INTO v_existing
    FROM public.attendance a
    WHERE a.live_session_id = p_session_id
      AND a.student_id = v_uid;

    v_new_joined := COALESCE(v_existing.joined_at, v_now);

    -- Preserve manual / already verified present/excused/late status
    IF v_existing.id IS NOT NULL AND v_existing.status::text IN ('present', 'excused', 'late') THEN
        UPDATE public.attendance
        SET joined_at = v_new_joined
        WHERE id = v_existing.id
        RETURNING attendance.status, attendance.method, attendance.joined_at, attendance.checked_in_at
        INTO v_new_status, v_new_method, v_new_joined, v_new_checked;

        RETURN QUERY
        SELECT v_new_status, v_new_method, v_new_joined, v_new_checked, v_ls.require_check_in_code;
        RETURN;
    END IF;

    IF v_ls.require_check_in_code = FALSE
       AND v_now >= (v_win.start_ts - INTERVAL '15 minutes')
       AND v_now <= v_win.end_ts THEN
        IF v_new_joined <= (v_win.start_ts + INTERVAL '15 minutes') THEN
            v_new_status := 'present'::public.attendance_status;
        ELSE
            v_new_status := 'late'::public.attendance_status;
        END IF;
        v_new_method := 'join_click';
        v_new_checked := v_now;
    ELSE
        -- Require code (or outside window): record joined_at awaiting code verification
        v_new_status := COALESCE(v_existing.status, 'absent'::public.attendance_status);
        v_new_method := 'join_click';
        v_new_checked := v_existing.checked_in_at;
    END IF;

    INSERT INTO public.attendance (
        live_session_id,
        student_id,
        status,
        method,
        joined_at,
        checked_in_at,
        marked_at,
        remarks
    )
    VALUES (
        p_session_id,
        v_uid,
        v_new_status,
        v_new_method,
        v_new_joined,
        v_new_checked,
        v_now,
        CASE
            WHEN v_new_checked IS NOT NULL THEN 'Joined session (auto-checked in)'
            ELSE 'Joined session link (awaiting check-in code)'
        END
    )
    ON CONFLICT (live_session_id, student_id)
    DO UPDATE SET
        joined_at = COALESCE(public.attendance.joined_at, EXCLUDED.joined_at),
        status = CASE
            WHEN public.attendance.status::text IN ('present', 'excused', 'late') THEN public.attendance.status
            ELSE EXCLUDED.status
        END,
        method = CASE
            WHEN public.attendance.status::text IN ('present', 'excused', 'late') THEN public.attendance.method
            ELSE EXCLUDED.method
        END,
        checked_in_at = COALESCE(public.attendance.checked_in_at, EXCLUDED.checked_in_at),
        marked_at = CASE
            WHEN public.attendance.status::text IN ('present', 'excused', 'late') THEN public.attendance.marked_at
            ELSE EXCLUDED.marked_at
        END,
        remarks = CASE
            WHEN public.attendance.status::text IN ('present', 'excused', 'late') THEN public.attendance.remarks
            ELSE EXCLUDED.remarks
        END;

    RETURN QUERY
    SELECT a.status, a.method, a.joined_at, a.checked_in_at, v_ls.require_check_in_code
    FROM public.attendance a
    WHERE a.live_session_id = p_session_id AND a.student_id = v_uid;
END;
$$;

-- 5. Fix submit_live_session_check_in: query course_enrollments / has_approved_course_access
CREATE OR REPLACE FUNCTION public.submit_live_session_check_in(
    p_session_id UUID,
    p_code TEXT
)
RETURNS TABLE (
    status public.attendance_status,
    method TEXT,
    joined_at TIMESTAMPTZ,
    checked_in_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_ls RECORD;
    v_win RECORD;
    v_existing RECORD;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_effective_join TIMESTAMPTZ;
    v_clean_code TEXT := regexp_replace(COALESCE(p_code, ''), '\s+', '', 'g');
    v_final_status public.attendance_status;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_ls
    FROM public.live_sessions ls
    WHERE ls.id = p_session_id;

    IF v_ls.id IS NULL THEN
        RAISE EXCEPTION 'Live session not found';
    END IF;

    IF NOT (
        public.has_approved_course_access(v_ls.course_id)
        OR EXISTS (
            SELECT 1 FROM public.course_enrollments ce
            WHERE ce.student_id = v_uid
              AND ce.course_id = v_ls.course_id
              AND (ce.status IN ('active', 'approved', 'completed', 'enrolled') OR ce.status IS NULL)
        )
    ) THEN
        RAISE EXCEPTION 'Only enrolled students with course access can check in to this session';
    END IF;

    IF v_ls.check_in_code IS NULL OR v_clean_code = '' THEN
        RAISE EXCEPTION 'Check-in has not been started by your instructor yet';
    END IF;

    IF v_ls.code_expires_at IS NULL OR v_ls.code_expires_at < v_now THEN
        RAISE EXCEPTION 'Check-in code has expired. Please ask your instructor for a new code.';
    END IF;

    IF v_clean_code <> v_ls.check_in_code THEN
        RAISE EXCEPTION 'Invalid 6-digit check-in code';
    END IF;

    SELECT * INTO v_win
    FROM public._live_session_window(v_ls.scheduled_date, v_ls.start_time, v_ls.end_time);

    SELECT a.* INTO v_existing
    FROM public.attendance a
    WHERE a.live_session_id = p_session_id
      AND a.student_id = v_uid;

    v_effective_join := COALESCE(v_existing.joined_at, v_now);

    IF v_effective_join > (v_win.start_ts + INTERVAL '15 minutes') THEN
        v_final_status := 'late'::public.attendance_status;
    ELSE
        v_final_status := 'present'::public.attendance_status;
    END IF;

    INSERT INTO public.attendance (
        live_session_id,
        student_id,
        status,
        method,
        joined_at,
        checked_in_at,
        marked_at,
        remarks
    )
    VALUES (
        p_session_id,
        v_uid,
        v_final_status,
        'code',
        v_effective_join,
        v_now,
        v_now,
        CASE
            WHEN v_final_status::text = 'late' THEN 'Verified via 6-digit check-in code (>15 min after start)'
            ELSE 'Verified via 6-digit check-in code'
        END
    )
    ON CONFLICT (live_session_id, student_id)
    DO UPDATE SET
        status = CASE
            WHEN public.attendance.method = 'manual' AND public.attendance.status::text IN ('present', 'excused')
                THEN public.attendance.status
            ELSE EXCLUDED.status
        END,
        method = CASE
            WHEN public.attendance.method = 'manual' AND public.attendance.status::text IN ('present', 'excused')
                THEN public.attendance.method
            ELSE 'code'
        END,
        joined_at = COALESCE(public.attendance.joined_at, EXCLUDED.joined_at),
        checked_in_at = v_now,
        marked_at = v_now,
        remarks = EXCLUDED.remarks;

    RETURN QUERY
    SELECT a.status, a.method, a.joined_at, a.checked_in_at
    FROM public.attendance a
    WHERE a.live_session_id = p_session_id AND a.student_id = v_uid;
END;
$$;

GRANT EXECUTE ON FUNCTION public.end_live_session(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_live_session_join(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_live_session_check_in(UUID, TEXT) TO authenticated;

-- 6. Scope student SELECT policy on live_sessions to enrolled courses only
DROP POLICY IF EXISTS "Live sessions select policy" ON public.live_sessions;
CREATE POLICY "Live sessions select policy"
    ON public.live_sessions FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND is_published = TRUE
            AND (
                public.has_approved_course_access(course_id)
                OR EXISTS (
                    SELECT 1 FROM public.course_enrollments ce
                    WHERE ce.course_id = live_sessions.course_id
                      AND ce.student_id = auth.uid()
                      AND (ce.status IN ('active', 'approved', 'completed', 'enrolled') OR ce.status IS NULL)
                )
            )
        )
    );
