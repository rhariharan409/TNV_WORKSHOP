-- ==============================================================================
-- Migration: 20240101000027_course_builder_enhancements.sql
-- Purpose  : Additive course builder upgrades:
--            1. Store integer duration_hours alongside existing duration text.
--            2. Create public.course_categories with case-insensitive uniqueness & RLS.
--            3. Create public 'course-thumbnails' storage bucket (JPG/PNG/WEBP, 2 MB).
--            4. Ensure draft courses are never visible to students/anon and
--               allow admin creators to update their own drafts cleanly.
-- Safe to re-run: Uses IF NOT EXISTS, ON CONFLICT DO NOTHING, DROP POLICY IF EXISTS.
-- ==============================================================================

-- 1. Integer duration_hours on public.courses (keep legacy duration column)
ALTER TABLE public.courses
    ADD COLUMN IF NOT EXISTS duration_hours INT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'courses_duration_hours_positive_check'
          AND conrelid = 'public.courses'::regclass
    ) THEN
        ALTER TABLE public.courses
            ADD CONSTRAINT courses_duration_hours_positive_check
            CHECK (duration_hours IS NULL OR duration_hours > 0);
    END IF;
END $$;

-- 2. Custom course categories table with case-insensitive duplicate guard
CREATE TABLE IF NOT EXISTS public.course_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    normalized_name TEXT GENERATED ALWAYS AS (lower(regexp_replace(btrim(name), '\s+', ' ', 'g'))) STORED,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP INDEX IF EXISTS public.unique_course_categories_normalized_name;
CREATE UNIQUE INDEX IF NOT EXISTS unique_course_categories_normalized_name
    ON public.course_categories (normalized_name);

INSERT INTO public.course_categories (name)
VALUES
    ('Cloud Computing'),
    ('AI & Machine Learning'),
    ('DevOps & Security'),
    ('Full-Stack Engineering'),
    ('Embedded Systems')
ON CONFLICT (normalized_name) DO NOTHING;

ALTER TABLE public.course_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Course categories viewable by all" ON public.course_categories;
CREATE POLICY "Course categories viewable by all"
    ON public.course_categories FOR SELECT
    TO anon, authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Admins insert course categories" ON public.course_categories;
CREATE POLICY "Admins insert course categories"
    ON public.course_categories FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin() OR public.is_super_admin());

DROP POLICY IF EXISTS "Super admins delete course categories" ON public.course_categories;
CREATE POLICY "Super admins delete course categories"
    ON public.course_categories FOR DELETE
    TO authenticated
    USING (public.is_super_admin());

-- 3. Public storage bucket for course thumbnails (JPG/PNG/WEBP, max 2 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'course-thumbnails',
    'course-thumbnails',
    TRUE,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = TRUE,
    file_size_limit = 2097152,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public read course thumbnails" ON storage.objects;
CREATE POLICY "Public read course thumbnails"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'course-thumbnails');

DROP POLICY IF EXISTS "Admins upload course thumbnails" ON storage.objects;
CREATE POLICY "Admins upload course thumbnails"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'course-thumbnails'
        AND (public.is_admin() OR public.is_super_admin())
    );

DROP POLICY IF EXISTS "Admins update course thumbnails" ON storage.objects;
CREATE POLICY "Admins update course thumbnails"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'course-thumbnails'
        AND (public.is_admin() OR public.is_super_admin())
    )
    WITH CHECK (
        bucket_id = 'course-thumbnails'
        AND (public.is_admin() OR public.is_super_admin())
    );

DROP POLICY IF EXISTS "Admins delete course thumbnails" ON storage.objects;
CREATE POLICY "Admins delete course thumbnails"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'course-thumbnails'
        AND (public.is_admin() OR public.is_super_admin())
    );

-- 4. Draft isolation + admin creator update safety on public.courses
DROP POLICY IF EXISTS "Courses select policy" ON public.courses;
CREATE POLICY "Courses select policy"
    ON public.courses FOR SELECT
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(id)
        OR public.is_assigned_instructor(id)
        OR (public.my_role_level() = 4 AND created_by = auth.uid())
        OR (
            public.my_role_level() <> 4
            AND is_published = TRUE
            AND COALESCE(LOWER(status), 'published') NOT IN ('draft', 'archived')
        )
    );

DROP POLICY IF EXISTS "Admins update courses" ON public.courses;
CREATE POLICY "Admins update courses"
    ON public.courses FOR UPDATE
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(id)
        OR (public.my_role_level() = 4 AND created_by = auth.uid())
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(id)
        OR (public.my_role_level() = 4 AND created_by = auth.uid())
    );
