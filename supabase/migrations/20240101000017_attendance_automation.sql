-- ==============================================================================
-- Migration: 20240101000017_attendance_automation.sql
-- Purpose  : Prompt 4 - Attendance Automation (live join tracking, 6-digit check-in
--            codes, late status, Google Meet import metadata, recorded watch %)
-- Safe to re-run: Uses IF NOT EXISTS, DROP POLICY IF EXISTS, CREATE OR REPLACE
-- Dependencies (from 000000..000016):
--   - public.attendance_status (enum, 000000)
--   - public.live_sessions (table, 000000)
--   - public.attendance (table, 000000)
--   - public.session_progress (table, 000000)
--   - public.enrollments (table, 000000)
--   - public.is_super_admin() (000013), public.is_assigned_instructor(UUID) (000013)
--   - public.is_assigned_admin(UUID) (000014)
-- ==============================================================================

-- 1. Extend attendance_status enum with 'late' (must be top-level outside transaction)
ALTER TYPE public.attendance_status ADD VALUE IF NOT EXISTS 'late';

-- 2. Extend public.live_sessions with check-in code configuration
ALTER TABLE public.live_sessions
    ADD COLUMN IF NOT EXISTS check_in_code TEXT,
    ADD COLUMN IF NOT EXISTS code_expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS require_check_in_code BOOLEAN NOT NULL DEFAULT TRUE;

-- 3. Extend public.attendance with automation & timing metadata
ALTER TABLE public.attendance
    ADD COLUMN IF NOT EXISTS method TEXT NOT NULL DEFAULT 'manual',
    ADD COLUMN IF NOT EXISTS joined_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;

DO $$ BEGIN
    ALTER TABLE public.attendance
        DROP CONSTRAINT IF EXISTS attendance_method_check;
    ALTER TABLE public.attendance
        ADD CONSTRAINT attendance_method_check
        CHECK (method IN ('join_click', 'code', 'import', 'manual'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 4. Extend public.session_progress for recorded session watch-time automation (>= 80%)
ALTER TABLE public.session_progress
    ADD COLUMN IF NOT EXISTS watch_seconds INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS duration_seconds INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS watch_percentage NUMERIC(5,2) NOT NULL DEFAULT 0;

-- 5. Internal helper: compute live session start/end UTC timestamps in Asia/Kolkata
CREATE OR REPLACE FUNCTION public._live_session_window(
    p_scheduled_date DATE,
    p_start_time TIME,
    p_end_time TIME
)
RETURNS TABLE (
    start_ts TIMESTAMPTZ,
    end_ts TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_start TIMESTAMPTZ;
    v_end   TIMESTAMPTZ;
BEGIN
    v_start := ((p_scheduled_date::timestamp + p_start_time) AT TIME ZONE 'Asia/Kolkata');
    v_end   := ((p_scheduled_date::timestamp + p_end_time)   AT TIME ZONE 'Asia/Kolkata');
    IF v_end <= v_start THEN
        v_end := v_end + INTERVAL '1 day';
    END IF;
    RETURN QUERY SELECT v_start, v_end;
END;
$$;

-- 6. Staff RPC: Generate 6-digit check-in code (valid 10 minutes) for a live session
CREATE OR REPLACE FUNCTION public.start_session_check_in(
    p_session_id UUID,
    p_require_code BOOLEAN DEFAULT TRUE
)
RETURNS TABLE (
    session_id UUID,
    check_in_code TEXT,
    code_expires_at TIMESTAMPTZ,
    require_check_in_code BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_course_id UUID;
    v_code TEXT;
    v_expires TIMESTAMPTZ;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT ls.course_id INTO v_course_id
    FROM public.live_sessions ls
    WHERE ls.id = p_session_id;

    IF v_course_id IS NULL THEN
        RAISE EXCEPTION 'Live session not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_course_id)
        OR public.is_assigned_instructor(v_course_id)
    ) THEN
        RAISE EXCEPTION 'Not authorized to manage check-in for this course';
    END IF;

    v_code := LPAD((floor(random() * 900000) + 100000)::INT::TEXT, 6, '0');
    v_expires := timezone('utc'::text, now()) + INTERVAL '10 minutes';

    UPDATE public.live_sessions
    SET check_in_code = v_code,
        code_expires_at = v_expires,
        require_check_in_code = COALESCE(p_require_code, TRUE)
    WHERE id = p_session_id;

    RETURN QUERY
    SELECT p_session_id, v_code, v_expires, COALESCE(p_require_code, TRUE);
END;
$$;

-- 7. Staff RPC: Toggle whether 6-digit check-in code is required on a live session
CREATE OR REPLACE FUNCTION public.set_session_check_in_requirement(
    p_session_id UUID,
    p_require_code BOOLEAN
)
RETURNS TABLE (
    session_id UUID,
    require_check_in_code BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_course_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT ls.course_id INTO v_course_id
    FROM public.live_sessions ls
    WHERE ls.id = p_session_id;

    IF v_course_id IS NULL THEN
        RAISE EXCEPTION 'Live session not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR public.is_assigned_admin(v_course_id)
        OR public.is_assigned_instructor(v_course_id)
    ) THEN
        RAISE EXCEPTION 'Not authorized to configure check-in for this course';
    END IF;

    UPDATE public.live_sessions
    SET require_check_in_code = COALESCE(p_require_code, TRUE)
    WHERE id = p_session_id;

    RETURN QUERY
    SELECT p_session_id, COALESCE(p_require_code, TRUE);
END;
$$;

-- 8. Student RPC: Record joined_at when clicking "Join Session" (before opening link)
--    If require_check_in_code = FALSE and joined inside session window, marks present/late automatically.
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

    IF NOT EXISTS (
        SELECT 1 FROM public.enrollments e
        WHERE e.student_id = v_uid
          AND e.course_id = v_ls.course_id
          AND e.status = 'approved'::public.enrollment_status
    ) THEN
        RAISE EXCEPTION 'Only approved enrolled students can join this session';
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

-- 9. Student RPC: Submit 6-digit check-in code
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

    IF NOT EXISTS (
        SELECT 1 FROM public.enrollments e
        WHERE e.student_id = v_uid
          AND e.course_id = v_ls.course_id
          AND e.status = 'approved'::public.enrollment_status
    ) THEN
        RAISE EXCEPTION 'Only approved enrolled students can check in to this session';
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

    -- Present = joined within window and <= 15 minutes after start; Late = > 15 minutes after start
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

GRANT EXECUTE ON FUNCTION public._live_session_window(DATE, TIME, TIME) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_session_check_in(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_session_check_in_requirement(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_live_session_join(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_live_session_check_in(UUID, TEXT) TO authenticated;

-- 10. Ensure role-scoped attendance RLS (students read own only; staff manage assigned courses only)
DROP POLICY IF EXISTS "Attendance viewable by student or admin" ON public.attendance;
CREATE POLICY "Attendance viewable by student or admin"
    ON public.attendance FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.live_sessions ls
            WHERE ls.id = attendance.live_session_id
              AND (public.is_assigned_admin(ls.course_id) OR public.is_assigned_instructor(ls.course_id))
        )
    );

DROP POLICY IF EXISTS "Only admins record attendance" ON public.attendance;
CREATE POLICY "Only admins record attendance"
    ON public.attendance FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.live_sessions ls
            WHERE ls.id = attendance.live_session_id
              AND (public.is_assigned_admin(ls.course_id) OR public.is_assigned_instructor(ls.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.live_sessions ls
            WHERE ls.id = attendance.live_session_id
              AND (public.is_assigned_admin(ls.course_id) OR public.is_assigned_instructor(ls.course_id))
        )
    );
