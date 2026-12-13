-- ==============================================================================
-- Migration: 20240101000023_preserve_first_published_at.sql
-- Purpose  : Preserve immutable courses.first_published_at on UPDATE when
--            already set, while keeping first-publish-only notification logic.
-- Safe to re-run: Uses CREATE OR REPLACE FUNCTION.
-- ==============================================================================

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
    IF TG_OP = 'UPDATE' AND OLD.first_published_at IS NOT NULL THEN
        NEW.first_published_at := OLD.first_published_at;
        RETURN NEW;
    END IF;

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
