-- ==============================================================================
-- Migration: 20240101000039_fix_live_session_check_in.sql
-- Purpose  : Idempotent repair & completeness migration for Live Session Check-In
--            (tables/columns, enum values, constraints, helper & RPC functions,
--             permission checks, RLS policies, and EXECUTE grants).
-- Safe to re-run: Uses IF NOT EXISTS, CREATE OR REPLACE, DROP ... IF EXISTS.
-- Note on SQLSTATE 55P04:
--   Avoids compile-time 'late'::public.attendance_status enum literals inside
--   CREATE FUNCTION bodies by casting through a runtime TEXT variable so the
--   entire script executes cleanly in a single Supabase SQL Editor run.
-- ==============================================================================

-- 1. Enum: ensure 'late' exists on public.attendance_status
ALTER TYPE public.attendance_status ADD VALUE IF NOT EXISTS 'late';

-- 2. Table columns: public.live_sessions
ALTER TABLE public.live_sessions
    ADD COLUMN IF NOT EXISTS check_in_code TEXT,
    ADD COLUMN IF NOT EXISTS code_expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS require_check_in_code BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ;

-- 3. Table columns & constraints: public.attendance
ALTER TABLE public.attendance
    ADD COLUMN IF NOT EXISTS method TEXT NOT NULL DEFAULT 'manual',
    ADD COLUMN IF NOT EXISTS joined_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS marked_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    ADD COLUMN IF NOT EXISTS marked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS remarks TEXT;

DO $$
BEGIN
    ALTER TABLE public.attendance
        DROP CONSTRAINT IF EXISTS attendance_method_check;
    ALTER TABLE public.attendance
        ADD CONSTRAINT attendance_method_check
        CHECK (method IN ('join_click', 'code', 'import', 'manual'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END
$$;

-- Ensure ON CONFLICT (live_session_id, student_id) target always exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class tbl ON tbl.oid = c.conrelid
        JOIN pg_namespace nsp ON nsp.oid = tbl.relnamespace
        WHERE nsp.nspname = 'public'
          AND tbl.relname = 'attendance'
          AND c.contype IN ('u', 'p')
          AND pg_get_constraintdef(c.oid) ILIKE '%(live_session_id, student_id)%'
    ) THEN
        ALTER TABLE public.attendance
            ADD CONSTRAINT unique_student_live_attendance UNIQUE (live_session_id, student_id);
    END IF;
EXCEPTION
    WHEN duplicate_table THEN NULL;
    WHEN duplicate_object THEN NULL;
END
$$;

-- 4. Table columns: public.session_progress (watch-time attendance tracking)
ALTER TABLE public.session_progress
    ADD COLUMN IF NOT EXISTS watch_seconds INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS duration_seconds INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS watch_percentage NUMERIC(5,2) NOT NULL DEFAULT 0;

-- 5. Helper: compute live session start/end UTC timestamps in Asia/Kolkata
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
    v_ls public.live_sessions%ROWTYPE;
    v_code TEXT;
    v_expires TIMESTAMPTZ;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_ls
    FROM public.live_sessions ls
    WHERE ls.id = p_session_id;

    IF v_ls.id IS NULL THEN
        RAISE EXCEPTION 'Live session not found';
    END IF;

    IF v_ls.ended_at IS NOT NULL THEN
        RAISE EXCEPTION 'Cannot start check-in for an ended live session';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (public.is_assigned_admin(v_ls.course_id) AND public.has_permission('manage_live_sessions'))
        OR public.is_assigned_instructor(v_ls.course_id)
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
        OR (public.is_assigned_admin(v_course_id) AND public.has_permission('manage_live_sessions'))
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

-- 8. Staff RPC: End a live session and immediately expire any active check-in code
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
        OR (public.is_assigned_admin(v_ls.course_id) AND public.has_permission('manage_live_sessions'))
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

-- 9. Student RPC: Record joined_at when clicking Join Session (auto check-in if code not required)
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
    v_new_status_text TEXT;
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

    IF COALESCE(v_ls.is_published, TRUE) = FALSE THEN
        RAISE EXCEPTION 'Live session is not published';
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

    -- Preserve manual / already verified present, excused, or late status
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
            v_new_status_text := 'present';
        ELSE
            v_new_status_text := 'late';
        END IF;
        v_new_status := v_new_status_text::public.attendance_status;
        v_new_method := 'join_click';
        v_new_checked := v_now;
    ELSE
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

-- 10. Student RPC: Submit 6-digit check-in code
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
    v_final_status_text TEXT;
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

    IF COALESCE(v_ls.is_published, TRUE) = FALSE THEN
        RAISE EXCEPTION 'Live session is not published';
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
        v_final_status_text := 'late';
    ELSE
        v_final_status_text := 'present';
    END IF;
    v_final_status := v_final_status_text::public.attendance_status;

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
            WHEN v_final_status_text = 'late' THEN 'Verified via 6-digit check-in code (>15 min after start)'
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

-- 11. Tighten execute privileges & grant authenticated callers access
REVOKE ALL ON FUNCTION public._live_session_window(DATE, TIME, TIME) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.start_session_check_in(UUID, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_session_check_in_requirement(UUID, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.end_live_session(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.log_live_session_join(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_live_session_check_in(UUID, TEXT) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public._live_session_window(DATE, TIME, TIME) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.start_session_check_in(UUID, BOOLEAN) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_session_check_in_requirement(UUID, BOOLEAN) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.end_live_session(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.log_live_session_join(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_live_session_check_in(UUID, TEXT) TO authenticated, service_role;

-- 12. Ensure scoped RLS on public.live_sessions and public.attendance
ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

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
              AND (
                  (public.is_assigned_admin(ls.course_id) AND public.has_permission('manage_live_sessions'))
                  OR public.is_assigned_instructor(ls.course_id)
              )
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.live_sessions ls
            WHERE ls.id = attendance.live_session_id
              AND (
                  (public.is_assigned_admin(ls.course_id) AND public.has_permission('manage_live_sessions'))
                  OR public.is_assigned_instructor(ls.course_id)
              )
        )
    );

-- Refresh PostgREST schema cache so new columns & RPCs are immediately callable
NOTIFY pgrst, 'reload schema';
