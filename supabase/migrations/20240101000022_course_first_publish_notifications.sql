-- ==============================================================================
-- Migration: 20240101000022_course_first_publish_notifications.sql
-- Purpose  : Notify all active students ONCE when a course is first published
--            (never on draft save, subsequent edits, or unpublish/republish).
--            Backfills existing published courses so they never notify again.
--            Does NOT touch account welcome or payment verification notifications.
-- Safe to re-run: Uses IF NOT EXISTS, idempotent backfill, CREATE OR REPLACE,
--                 and DROP TRIGGER IF EXISTS.
-- ==============================================================================

-- 1. Track immutable first-publication timestamp on public.courses
ALTER TABLE public.courses
    ADD COLUMN IF NOT EXISTS first_published_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_courses_first_published_at
    ON public.courses (first_published_at)
    WHERE first_published_at IS NOT NULL;

-- 2. Backfill already-published (or previously published) courses so edits or
--    republishes never re-notify students
UPDATE public.courses
SET first_published_at = COALESCE(published_at, updated_at, created_at, timezone('utc'::text, now()))
WHERE first_published_at IS NULL
  AND (
      is_published = TRUE
      OR LOWER(COALESCE(status, '')) = 'published'
      OR published_at IS NOT NULL
  );

-- 3. Replace course publish trigger function so notifications fire ONCE on
--    initial publication only (uses valid 'info' notification_type enum value)
CREATE OR REPLACE FUNCTION public.notify_all_students_on_course_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_course_title TEXT;
BEGIN
    IF NEW.is_published = TRUE
       AND COALESCE(LOWER(NEW.status), 'published') <> 'draft'
       AND NEW.first_published_at IS NULL
       AND (TG_OP = 'INSERT' OR OLD.first_published_at IS NULL) THEN

        NEW.first_published_at := COALESCE(NEW.published_at, v_now);
        IF NEW.published_at IS NULL THEN
            NEW.published_at := NEW.first_published_at;
        END IF;

        v_course_title := COALESCE(NULLIF(TRIM(NEW.title), ''), 'New Course');

        INSERT INTO public.notifications (
            user_id,
            title,
            message,
            type,
            link,
            link_url,
            is_read,
            created_at
        )
        SELECT
            p.id,
            'New course available',
            '"' || v_course_title || '" is now available for enrollment! Check it out and start learning.',
            'info'::public.notification_type,
            '/student/available-courses',
            '/student/available-courses',
            FALSE,
            v_now
        FROM public.profiles p
        WHERE p.role = 'student'::public.user_role
          AND COALESCE(p.is_suspended, FALSE) = FALSE;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_course_published_notify_all ON public.courses;
CREATE TRIGGER trg_course_published_notify_all
    BEFORE INSERT OR UPDATE ON public.courses
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_all_students_on_course_publish();
