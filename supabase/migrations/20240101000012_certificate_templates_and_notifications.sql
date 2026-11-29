-- ==============================================================================
-- TNV WORKSHOP — CERTIFICATE TEMPLATES, COURSE EXAMS, COMPLAINTS & NOTIFICATIONS
-- Migration: 20240101000012_certificate_templates_and_notifications.sql
-- ==============================================================================

-- 1. CERTIFICATE TEMPLATES TABLE UPDATES
ALTER TABLE public.certificate_templates ADD COLUMN IF NOT EXISTS file_path TEXT;
ALTER TABLE public.certificate_templates ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.certificate_templates ADD COLUMN IF NOT EXISTS layout TEXT DEFAULT 'classic';

-- 2. COURSES TABLE UPDATES: CERTIFICATE TEMPLATE LINK
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS certificate_template_id UUID REFERENCES public.certificate_templates(id) ON DELETE SET NULL;

-- 3. STORAGE BUCKET FOR CERTIFICATE TEMPLATES (PDF / PNG / JPG)
INSERT INTO storage.buckets (id, name, public)
VALUES ('certificate-templates', 'certificate-templates', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Bucket RLS: Public read, admin-only write
DROP POLICY IF EXISTS "Public read certificate templates" ON storage.objects;
CREATE POLICY "Public read certificate templates"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'certificate-templates');

DROP POLICY IF EXISTS "Admins upload certificate templates" ON storage.objects;
CREATE POLICY "Admins upload certificate templates"
    ON storage.objects FOR ALL
    TO authenticated
    USING (
        bucket_id = 'certificate-templates' AND (
            public.is_admin() OR public.is_super_admin() OR EXISTS (
                SELECT 1 FROM public.profiles WHERE id = auth.uid() AND (role = 'admin' OR role = 'super_admin')
            )
        )
    )
    WITH CHECK (
        bucket_id = 'certificate-templates' AND (
            public.is_admin() OR public.is_super_admin() OR EXISTS (
                SELECT 1 FROM public.profiles WHERE id = auth.uid() AND (role = 'admin' OR role = 'super_admin')
            )
        )
    );

-- 4. FEEDBACK / COMPLAINTS TABLE UPDATES
-- Allow flexible category string and link to enrolled course
ALTER TABLE public.feedback ALTER COLUMN category TYPE TEXT;
ALTER TABLE public.feedback ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL;

-- 5. EXAMINATIONS RLS POLICIES
-- Ensure exams are visible to admins (including drafts) and enrolled students (when published)
DROP POLICY IF EXISTS "Examinations select policy" ON public.examinations;
DROP POLICY IF EXISTS "Examinations viewable by enrolled or admin" ON public.examinations;

CREATE POLICY "Examinations select policy"
    ON public.examinations FOR SELECT
    USING (
        public.is_admin()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND (role = 'admin' OR role = 'super_admin')
        )
        OR (
            is_published = TRUE
            AND (
                public.has_approved_course_access(course_id)
                OR EXISTS (
                    SELECT 1 FROM public.course_enrollments
                    WHERE course_id = examinations.course_id
                      AND student_id = auth.uid()
                      AND status IN ('active', 'completed', 'enrolled')
                )
            )
        )
    );

-- 6. NOTIFICATIONS TABLE SCHEMA & RLS
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS link TEXT;

-- Sync link and link_url so either can be written/read
CREATE OR REPLACE FUNCTION public.sync_notification_link()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.link IS NOT NULL AND NEW.link_url IS NULL THEN
        NEW.link_url := NEW.link;
    ELSIF NEW.link_url IS NOT NULL AND NEW.link IS NULL THEN
        NEW.link := NEW.link_url;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_notification_link ON public.notifications;
CREATE TRIGGER trg_sync_notification_link
    BEFORE INSERT OR UPDATE ON public.notifications
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_notification_link();

-- Ensure notifications RLS allows students to read and update (mark read) their own rows
DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications"
    ON public.notifications FOR SELECT
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin() OR public.is_super_admin());

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications"
    ON public.notifications FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin() OR public.is_super_admin())
    WITH CHECK (user_id = auth.uid() OR public.is_admin() OR public.is_super_admin());

-- 7. POSTGRES TRIGGERS FOR AUTOMATIC NOTIFICATIONS

-- 7a. When an admin publishes a new course, notify ALL students
CREATE OR REPLACE FUNCTION public.notify_all_students_on_course_publish()
RETURNS TRIGGER AS $$
DECLARE
    v_student RECORD;
BEGIN
    -- Only fire when a course becomes published
    IF NEW.is_published = TRUE AND (TG_OP = 'INSERT' OR OLD.is_published IS NULL OR OLD.is_published = FALSE) THEN
        FOR v_student IN
            SELECT id FROM public.profiles WHERE role = 'student' OR role IS NULL
        LOOP
            INSERT INTO public.notifications (user_id, title, message, type, link, is_read, created_at)
            VALUES (
                v_student.id,
                'New course available',
                'New course available: ' || NEW.title,
                'course',
                '/student/courses/' || NEW.id,
                FALSE,
                timezone('utc'::text, now())
            );
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_course_published_notify_all ON public.courses;
CREATE TRIGGER trg_course_published_notify_all
    AFTER INSERT OR UPDATE OF is_published, status ON public.courses
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_all_students_on_course_publish();

-- 7b. When a live session is scheduled or updated, notify ENROLLED students only
CREATE OR REPLACE FUNCTION public.notify_enrolled_on_live_session()
RETURNS TRIGGER AS $$
DECLARE
    v_enr RECORD;
    v_action TEXT;
    v_course_title TEXT;
BEGIN
    IF NEW.course_id IS NOT NULL THEN
        SELECT title INTO v_course_title FROM public.courses WHERE id = NEW.course_id;
        v_action := CASE WHEN TG_OP = 'INSERT' THEN 'Live Session Scheduled' ELSE 'Live Session Updated' END;

        FOR v_enr IN
            SELECT student_id FROM public.course_enrollments
            WHERE course_id = NEW.course_id AND (status = 'active' OR status = 'completed' OR status IS NULL)
        LOOP
            INSERT INTO public.notifications (user_id, title, message, type, link, is_read, created_at)
            VALUES (
                v_enr.student_id,
                v_action,
                v_action || ': ' || NEW.title || (CASE WHEN v_course_title IS NOT NULL THEN ' (' || v_course_title || ')' ELSE '' END),
                'live_session',
                '/student/live-sessions',
                FALSE,
                timezone('utc'::text, now())
            );
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_live_session_notify_enrolled ON public.live_sessions;
CREATE TRIGGER trg_live_session_notify_enrolled
    AFTER INSERT OR UPDATE ON public.live_sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_enrolled_on_live_session();

-- 7c. When learning material is uploaded, notify ENROLLED students only
CREATE OR REPLACE FUNCTION public.notify_enrolled_on_learning_material()
RETURNS TRIGGER AS $$
DECLARE
    v_enr RECORD;
    v_course_id UUID;
    v_course_title TEXT;
BEGIN
    v_course_id := NEW.course_id;
    -- If module_id is present, get course_id via module
    IF v_course_id IS NULL AND NEW.module_id IS NOT NULL THEN
        SELECT course_id INTO v_course_id FROM public.modules WHERE id = NEW.module_id;
    END IF;

    IF v_course_id IS NOT NULL THEN
        SELECT title INTO v_course_title FROM public.courses WHERE id = v_course_id;

        FOR v_enr IN
            SELECT student_id FROM public.course_enrollments
            WHERE course_id = v_course_id AND (status = 'active' OR status = 'completed' OR status IS NULL)
        LOOP
            INSERT INTO public.notifications (user_id, title, message, type, link, is_read, created_at)
            VALUES (
                v_enr.student_id,
                'New Study Material Available',
                'New study material uploaded: ' || NEW.title || (CASE WHEN v_course_title IS NOT NULL THEN ' in ' || v_course_title ELSE '' END),
                'material',
                '/student/courses/' || v_course_id,
                FALSE,
                timezone('utc'::text, now())
            );
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_learning_material_notify_enrolled ON public.learning_materials;
CREATE TRIGGER trg_learning_material_notify_enrolled
    AFTER INSERT ON public.learning_materials
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_enrolled_on_learning_material();

-- 7d. When an assignment is created, notify ENROLLED students only
CREATE OR REPLACE FUNCTION public.notify_enrolled_on_assignment()
RETURNS TRIGGER AS $$
DECLARE
    v_enr RECORD;
    v_course_title TEXT;
BEGIN
    IF NEW.course_id IS NOT NULL THEN
        SELECT title INTO v_course_title FROM public.courses WHERE id = NEW.course_id;

        FOR v_enr IN
            SELECT student_id FROM public.course_enrollments
            WHERE course_id = NEW.course_id AND (status = 'active' OR status = 'completed' OR status IS NULL)
        LOOP
            INSERT INTO public.notifications (user_id, title, message, type, link, is_read, created_at)
            VALUES (
                v_enr.student_id,
                'New Assignment Posted',
                'New assignment: ' || NEW.title || (CASE WHEN v_course_title IS NOT NULL THEN ' (' || v_course_title || ')' ELSE '' END),
                'assignment',
                '/student/assignments',
                FALSE,
                timezone('utc'::text, now())
            );
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_assignment_notify_enrolled ON public.assignments;
CREATE TRIGGER trg_assignment_notify_enrolled
    AFTER INSERT ON public.assignments
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_enrolled_on_assignment();
