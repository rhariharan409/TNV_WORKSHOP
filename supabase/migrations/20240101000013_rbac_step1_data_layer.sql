-- ==============================================================================
-- TNV WORKSHOP — RBAC STEP 1: DATA LAYER, HIERARCHY, PERMISSIONS & RLS
-- Migration: 20240101000013_rbac_step1_data_layer.sql
--
-- Hierarchy (level):
--   master_admin (6) > super_admin (5) > admin (4) > admin_assistant (3)
--   > instructor (2) > student (1)
-- Each role inherits permissions of all roles strictly below it.
-- ==============================================================================

-- 1. DROP POLICIES THAT DIRECTLY REFERENCE profiles.role BEFORE ALTERING ENUM TYPE
DROP POLICY IF EXISTS "Profiles are viewable by owner or admin" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile (except role and suspension)" ON public.profiles;
DROP POLICY IF EXISTS "Profiles can be created by authenticated user or admin" ON public.profiles;

DROP POLICY IF EXISTS "Admins read all courses including drafts" ON public.courses;
DROP POLICY IF EXISTS "Courses select policy" ON public.courses;
DROP POLICY IF EXISTS "Courses viewable by approved students or admins" ON public.courses;
DROP POLICY IF EXISTS "Admins manage all courses" ON public.courses;
DROP POLICY IF EXISTS "Admins have full control over courses" ON public.courses;

DROP POLICY IF EXISTS "Modules select policy" ON public.modules;
DROP POLICY IF EXISTS "Modules viewable by approved students or admins" ON public.modules;
DROP POLICY IF EXISTS "Admins have full control over modules" ON public.modules;

DROP POLICY IF EXISTS "Sessions select policy" ON public.sessions;
DROP POLICY IF EXISTS "Sessions viewable by approved students or admins" ON public.sessions;
DROP POLICY IF EXISTS "Admins have full control over sessions" ON public.sessions;

DROP POLICY IF EXISTS "Video lectures viewable by approved students" ON public.video_lectures;
DROP POLICY IF EXISTS "Admins have full control over video lectures" ON public.video_lectures;

DROP POLICY IF EXISTS "Learning materials viewable by approved students" ON public.learning_materials;
DROP POLICY IF EXISTS "Admins have full control over learning materials" ON public.learning_materials;

DROP POLICY IF EXISTS "Examinations select policy" ON public.examinations;
DROP POLICY IF EXISTS "Examinations viewable by enrolled or admin" ON public.examinations;
DROP POLICY IF EXISTS "Examinations viewable by approved students" ON public.examinations;
DROP POLICY IF EXISTS "Admins manage examinations" ON public.examinations;

DROP POLICY IF EXISTS "Exam questions viewable by approved students" ON public.exam_questions;
DROP POLICY IF EXISTS "Admins manage exam questions" ON public.exam_questions;

DROP POLICY IF EXISTS "Quizzes viewable by approved students" ON public.quizzes;
DROP POLICY IF EXISTS "Admins manage quizzes" ON public.quizzes;

DROP POLICY IF EXISTS "Quiz questions viewable by approved students" ON public.quiz_questions;
DROP POLICY IF EXISTS "Admins manage quiz questions" ON public.quiz_questions;

DROP POLICY IF EXISTS "Assignments viewable by approved students" ON public.assignments;
DROP POLICY IF EXISTS "Admins manage assignments" ON public.assignments;

DROP POLICY IF EXISTS "Assignment questions viewable by approved students" ON public.assignment_questions;
DROP POLICY IF EXISTS "Admins manage assignment questions" ON public.assignment_questions;

DROP POLICY IF EXISTS "Live sessions select policy" ON public.live_sessions;
DROP POLICY IF EXISTS "Live sessions viewable by approved students" ON public.live_sessions;
DROP POLICY IF EXISTS "Admins manage live sessions" ON public.live_sessions;

DROP POLICY IF EXISTS "Course enrollments select policy" ON public.course_enrollments;
DROP POLICY IF EXISTS "Students view own course enrollments; Admins view all" ON public.course_enrollments;
DROP POLICY IF EXISTS "Students and admins insert course enrollments" ON public.course_enrollments;
DROP POLICY IF EXISTS "Admins manage course enrollments" ON public.course_enrollments;

DROP POLICY IF EXISTS "Payments select policy" ON public.payments;
DROP POLICY IF EXISTS "Students can view own payments; Admins can view all" ON public.payments;
DROP POLICY IF EXISTS "Students submit payments" ON public.payments;
DROP POLICY IF EXISTS "Admins manage payments" ON public.payments;
DROP POLICY IF EXISTS "Only admins can verify or update payments" ON public.payments;

DROP POLICY IF EXISTS "Certificates select policy" ON public.certificates;
DROP POLICY IF EXISTS "Certificates viewable by everyone for verification" ON public.certificates;
DROP POLICY IF EXISTS "Admins manage certificates" ON public.certificates;

DROP POLICY IF EXISTS "Admins upload certificate templates" ON storage.objects;

DROP FUNCTION IF EXISTS public.get_auth_role();

-- 2. EXPAND user_role ENUM SAFELY & ADD role_level TO profiles
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_type
        WHERE typname = 'user_role'
          AND typnamespace = 'public'::regnamespace
    ) THEN
        DROP TYPE IF EXISTS public.user_role_v2;
        CREATE TYPE public.user_role_v2 AS ENUM (
            'student',
            'instructor',
            'admin_assistant',
            'admin',
            'super_admin',
            'master_admin'
        );

        ALTER TABLE public.profiles ALTER COLUMN role DROP DEFAULT;
        ALTER TABLE public.profiles
            ALTER COLUMN role TYPE public.user_role_v2
            USING (
                CASE role::text
                    WHEN 'admin' THEN 'admin'
                    WHEN 'super_admin' THEN 'admin'
                    WHEN 'instructor' THEN 'instructor'
                    WHEN 'admin_assistant' THEN 'admin_assistant'
                    WHEN 'master_admin' THEN 'master_admin'
                    ELSE 'student'
                END
            )::public.user_role_v2;

        DROP TYPE public.user_role;
        ALTER TYPE public.user_role_v2 RENAME TO user_role;
    ELSE
        CREATE TYPE public.user_role AS ENUM (
            'student',
            'instructor',
            'admin_assistant',
            'admin',
            'super_admin',
            'master_admin'
        );
    END IF;
END $$;

ALTER TABLE public.profiles
    ALTER COLUMN role SET DEFAULT 'student'::public.user_role;

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS role_level SMALLINT NOT NULL DEFAULT 1;

-- 3. ROLE <-> LEVEL MAPPING & TRIGGER TO KEEP profiles.role_level IN SYNC
CREATE OR REPLACE FUNCTION public.role_to_level(p_role public.user_role)
RETURNS SMALLINT AS $$
BEGIN
    RETURN CASE p_role
        WHEN 'master_admin'::public.user_role THEN 6
        WHEN 'super_admin'::public.user_role THEN 5
        WHEN 'admin'::public.user_role THEN 4
        WHEN 'admin_assistant'::public.user_role THEN 3
        WHEN 'instructor'::public.user_role THEN 2
        ELSE 1
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.sync_profile_role_level()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role IS NULL THEN
        NEW.role := 'student'::public.user_role;
    END IF;
    NEW.role_level := public.role_to_level(NEW.role);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_profile_role_level ON public.profiles;
CREATE TRIGGER trg_sync_profile_role_level
    BEFORE INSERT OR UPDATE OF role, role_level ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_profile_role_level();

UPDATE public.profiles
SET role_level = public.role_to_level(role);

CREATE INDEX IF NOT EXISTS idx_profiles_role_level ON public.profiles(role_level);

-- 4. COURSE_INSTRUCTORS TABLE (ensure exists with FK + unique constraint)
CREATE TABLE IF NOT EXISTS public.course_instructors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    instructor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_course_instructor UNIQUE (course_id, instructor_id)
);

CREATE INDEX IF NOT EXISTS idx_course_instructors_course ON public.course_instructors(course_id);
CREATE INDEX IF NOT EXISTS idx_course_instructors_instructor ON public.course_instructors(instructor_id);

ALTER TABLE public.course_instructors ENABLE ROW LEVEL SECURITY;

-- 5. ROLE_PERMISSIONS TABLE & SPEC-ALIGNED SEED DATA
CREATE TABLE IF NOT EXISTS public.role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role public.user_role NOT NULL,
    permission TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_role_permission UNIQUE (role, permission)
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON public.role_permissions(role);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission ON public.role_permissions(permission);

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

INSERT INTO public.role_permissions (role, permission, description) VALUES
    -- Student (level 1)
    ('student'::public.user_role, 'view_available_courses', 'View and access available courses'),
    ('student'::public.user_role, 'edit_own_profile', 'Edit own profile details'),

    -- Instructor (level 2)
    ('instructor'::public.user_role, 'view_assigned_courses', 'Full access to assigned courses only'),
    ('instructor'::public.user_role, 'manage_assigned_modules_videos', 'Manage course modules and videos for assigned courses'),
    ('instructor'::public.user_role, 'manage_assigned_questions', 'Create and manage questions for assigned courses'),

    -- Admin Assistant / Sub-admin (level 3 - editable placeholder set)
    ('admin_assistant'::public.user_role, 'view_courses', 'View courses in staff panel'),
    ('admin_assistant'::public.user_role, 'edit_course_content', 'Edit course content (modules, sessions, videos)'),

    -- Admin (level 4 - full existing admin features + instructor management)
    ('admin'::public.user_role, 'invite_instructors', 'Invite instructors via email link'),
    ('admin'::public.user_role, 'review_instructor_requests', 'Accept or reject instructor requests'),
    ('admin'::public.user_role, 'assign_course_instructors', 'Assign courses to instructors'),
    ('admin'::public.user_role, 'manage_courses', 'Edit and manage courses'),
    ('admin'::public.user_role, 'manage_students', 'Manage student enrollments and approvals'),
    ('admin'::public.user_role, 'manage_assignments', 'Manage assignments and submissions'),
    ('admin'::public.user_role, 'manage_examinations', 'Manage examinations and results'),
    ('admin'::public.user_role, 'manage_live_sessions', 'Manage live sessions and attendance'),
    ('admin'::public.user_role, 'manage_certificates', 'Manage certificates and templates'),
    ('admin'::public.user_role, 'manage_feedback', 'View and respond to student complaints'),
    ('admin'::public.user_role, 'manage_notifications', 'Manage notifications'),
    ('admin'::public.user_role, 'view_reports', 'View reports and export CSVs'),
    ('admin'::public.user_role, 'manage_instructors', 'Manage instructor directory'),

    -- Super Admin (level 5)
    ('super_admin'::public.user_role, 'create_subadmins', 'Create admin assistant (sub-admin) accounts'),
    ('super_admin'::public.user_role, 'manage_subadmin_access', 'Manage admin assistant (sub-admin) permissions'),

    -- Master Admin (level 6)
    ('master_admin'::public.user_role, 'manage_all_users', 'Manage all users strictly below master_admin'),
    ('master_admin'::public.user_role, 'manage_all_roles', 'Change user roles strictly below master_admin'),
    ('master_admin'::public.user_role, 'manage_platform_settings', 'Manage platform settings')
ON CONFLICT (role, permission) DO NOTHING;

-- 6. SECURITY & PERMISSION SQL HELPERS
CREATE OR REPLACE FUNCTION public.my_role_level()
RETURNS SMALLINT AS $$
DECLARE
    v_level SMALLINT;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN 0;
    END IF;

    SELECT COALESCE(p.role_level, public.role_to_level(p.role), 1)
    INTO v_level
    FROM public.profiles p
    WHERE p.id = auth.uid();

    RETURN COALESCE(v_level, 0);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS public.user_role AS $$
DECLARE
    v_role public.user_role;
BEGIN
    SELECT role INTO v_role
    FROM public.profiles
    WHERE id = auth.uid();

    RETURN COALESCE(v_role, 'student'::public.user_role);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.my_role_level() >= 4;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.my_role_level() >= 5;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_master_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.my_role_level() >= 6;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_assigned_instructor(p_course_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    IF p_course_id IS NULL OR auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;

    RETURN EXISTS (
        SELECT 1
        FROM public.course_instructors ci
        JOIN public.profiles p ON p.id = ci.instructor_id
        WHERE ci.course_id = p_course_id
          AND ci.instructor_id = auth.uid()
          AND COALESCE(p.role_level, public.role_to_level(p.role)) >= 2
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.has_permission(p_perm TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    v_level SMALLINT;
BEGIN
    v_level := public.my_role_level();
    IF v_level <= 0 OR p_perm IS NULL OR btrim(p_perm) = '' THEN
        RETURN FALSE;
    END IF;

    -- Master Admin has complete access
    IF v_level >= 6 THEN
        RETURN TRUE;
    END IF;

    -- Hierarchy inheritance: user has permission if granted to their role or any role below them
    RETURN EXISTS (
        SELECT 1
        FROM public.role_permissions rp
        WHERE rp.permission = p_perm
          AND public.role_to_level(rp.role) <= v_level
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_my_permissions()
RETURNS TABLE (permission TEXT) AS $$
DECLARE
    v_level SMALLINT;
BEGIN
    v_level := public.my_role_level();
    IF v_level <= 0 THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT DISTINCT rp.permission
    FROM public.role_permissions rp
    WHERE v_level >= 6 OR public.role_to_level(rp.role) <= v_level
    ORDER BY rp.permission;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.role_to_level(public.user_role) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.my_role_level() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_auth_role() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_master_admin() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_assigned_instructor(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_permissions() TO authenticated;

-- 7. DB-ENFORCED ROLE MANAGEMENT HELPER RPC (strictly below caller's level)
CREATE OR REPLACE FUNCTION public.change_user_role(
    p_target_user_id UUID,
    p_new_role public.user_role
)
RETURNS JSONB AS $$
DECLARE
    v_caller_level SMALLINT;
    v_target_current_level SMALLINT;
    v_new_level SMALLINT;
BEGIN
    v_caller_level := public.my_role_level();
    IF v_caller_level < 4 THEN
        RAISE EXCEPTION 'Forbidden: Insufficient privileges to change user roles.';
    END IF;

    IF p_target_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Forbidden: You cannot change your own role.';
    END IF;

    SELECT COALESCE(role_level, public.role_to_level(role))
    INTO v_target_current_level
    FROM public.profiles
    WHERE id = p_target_user_id;

    IF v_target_current_level IS NULL THEN
        RAISE EXCEPTION 'Target user profile not found.';
    END IF;

    v_new_level := public.role_to_level(p_new_role);

    -- Enforce strictly-below rule on BOTH current target role and new role
    IF v_caller_level <= v_target_current_level THEN
        RAISE EXCEPTION 'Forbidden: You can only manage users strictly below your own role level.';
    END IF;

    IF v_caller_level <= v_new_level THEN
        RAISE EXCEPTION 'Forbidden: You can only assign roles strictly below your own role level.';
    END IF;

    UPDATE public.profiles
    SET role = p_new_role,
        role_level = v_new_level,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_target_user_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'user_id', p_target_user_id,
        'role', p_new_role::text,
        'role_level', v_new_level
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.change_user_role(UUID, public.user_role) TO authenticated;

-- 8. ROLE_PERMISSIONS RLS
DROP POLICY IF EXISTS "Role permissions readable by authenticated" ON public.role_permissions;
CREATE POLICY "Role permissions readable by authenticated"
    ON public.role_permissions FOR SELECT
    TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Super admin and master admin manage lower role permissions" ON public.role_permissions;
CREATE POLICY "Super admin and master admin manage lower role permissions"
    ON public.role_permissions FOR ALL
    TO authenticated
    USING (
        public.has_permission('manage_subadmin_access')
        AND public.role_to_level(role) < public.my_role_level()
    )
    WITH CHECK (
        public.has_permission('manage_subadmin_access')
        AND public.role_to_level(role) < public.my_role_level()
    );

-- 9. COURSE_INSTRUCTORS RLS
DROP POLICY IF EXISTS "Course instructors readable by owner or staff" ON public.course_instructors;
CREATE POLICY "Course instructors readable by owner or staff"
    ON public.course_instructors FOR SELECT
    TO authenticated
    USING (
        instructor_id = auth.uid()
        OR public.my_role_level() >= 3
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Admins manage course instructors" ON public.course_instructors;
CREATE POLICY "Admins manage course instructors"
    ON public.course_instructors FOR ALL
    TO authenticated
    USING (public.is_admin() OR public.has_permission('assign_course_instructors'))
    WITH CHECK (public.is_admin() OR public.has_permission('assign_course_instructors'));

-- 10. PROFILES RLS (Hierarchy-enforced role protection)
CREATE POLICY "Profiles are viewable by owner or admin"
    ON public.profiles FOR SELECT
    USING (
        auth.uid() = id
        OR public.is_admin()
        OR public.has_permission('create_subadmins')
        OR public.has_permission('manage_all_users')
    );

CREATE POLICY "Profiles can be created by authenticated user or admin"
    ON public.profiles FOR INSERT
    WITH CHECK (
        (auth.uid() = id AND role = 'student'::public.user_role)
        OR (
            public.my_role_level() >= 4
            AND public.role_to_level(role) < public.my_role_level()
        )
    );

CREATE POLICY "Users can update own profile (except role and suspension)"
    ON public.profiles FOR UPDATE
    USING (
        auth.uid() = id
        OR (
            public.my_role_level() >= 4
            AND public.my_role_level() > COALESCE(role_level, public.role_to_level(role))
        )
    )
    WITH CHECK (
        (
            public.my_role_level() >= 4
            AND public.my_role_level() > public.role_to_level(role)
        )
        OR (
            auth.uid() = id
            AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
            AND COALESCE(role_level, 1) = (SELECT COALESCE(p.role_level, 1) FROM public.profiles p WHERE p.id = auth.uid())
            AND is_suspended = (SELECT p.is_suspended FROM public.profiles p WHERE p.id = auth.uid())
        )
    );

-- 11. COURSES RLS
CREATE POLICY "Courses select policy"
    ON public.courses FOR SELECT
    USING (
        public.is_admin()
        OR public.has_permission('view_courses')
        OR public.is_assigned_instructor(id)
        OR (
            is_published = TRUE
            AND (status = 'published' OR status = 'active' OR status IS NULL)
        )
    );

CREATE POLICY "Admins manage all courses"
    ON public.courses FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin() OR public.has_permission('manage_courses'));

DROP POLICY IF EXISTS "Admins update courses" ON public.courses;
CREATE POLICY "Admins update courses"
    ON public.courses FOR UPDATE
    TO authenticated
    USING (
        public.is_admin()
        OR public.has_permission('manage_courses')
        OR public.has_permission('edit_course_content')
    )
    WITH CHECK (
        public.is_admin()
        OR public.has_permission('manage_courses')
        OR public.has_permission('edit_course_content')
    );

DROP POLICY IF EXISTS "Admins delete courses" ON public.courses;
CREATE POLICY "Admins delete courses"
    ON public.courses FOR DELETE
    TO authenticated
    USING (public.is_admin() OR public.has_permission('manage_courses'));

-- 12. MODULES, SESSIONS, VIDEO LECTURES & LEARNING MATERIALS RLS
-- Instructors can ONLY read/write modules, sessions, videos & materials of assigned courses.
-- Students CANNOT modify course content. Admin+ see and manage everything.
CREATE POLICY "Modules select policy"
    ON public.modules FOR SELECT
    USING (
        public.is_admin()
        OR public.has_permission('view_courses')
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() <> 2
            AND (
                is_published = TRUE
                OR EXISTS (
                    SELECT 1 FROM public.courses c
                    WHERE c.id = modules.course_id
                      AND (c.is_published = TRUE OR c.status = 'published')
                )
            )
        )
    );

DROP POLICY IF EXISTS "Staff and assigned instructors manage modules" ON public.modules;
CREATE POLICY "Staff and assigned instructors manage modules"
    ON public.modules FOR ALL
    TO authenticated
    USING (
        public.is_admin()
        OR public.has_permission('edit_course_content')
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_admin()
        OR public.has_permission('edit_course_content')
        OR public.is_assigned_instructor(course_id)
    );

CREATE POLICY "Sessions select policy"
    ON public.sessions FOR SELECT
    USING (
        public.is_admin()
        OR public.has_permission('view_courses')
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = sessions.module_id
              AND public.is_assigned_instructor(m.course_id)
        )
        OR (
            public.my_role_level() <> 2
            AND (
                is_published = TRUE
                OR EXISTS (
                    SELECT 1 FROM public.modules m
                    JOIN public.courses c ON c.id = m.course_id
                    WHERE m.id = sessions.module_id
                      AND (c.is_published = TRUE OR c.status = 'published')
                )
            )
        )
    );

DROP POLICY IF EXISTS "Staff and assigned instructors manage sessions" ON public.sessions;
CREATE POLICY "Staff and assigned instructors manage sessions"
    ON public.sessions FOR ALL
    TO authenticated
    USING (
        public.is_admin()
        OR public.has_permission('edit_course_content')
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = sessions.module_id
              AND public.is_assigned_instructor(m.course_id)
        )
    )
    WITH CHECK (
        public.is_admin()
        OR public.has_permission('edit_course_content')
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = sessions.module_id
              AND public.is_assigned_instructor(m.course_id)
        )
    );

CREATE POLICY "Video lectures select policy"
    ON public.video_lectures FOR SELECT
    USING (
        public.is_admin()
        OR public.has_permission('view_courses')
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = video_lectures.session_id
              AND public.is_assigned_instructor(m.course_id)
        )
        OR (
            public.my_role_level() <> 2
            AND is_available = TRUE
            AND EXISTS (
                SELECT 1 FROM public.sessions s
                JOIN public.modules m ON m.id = s.module_id
                WHERE s.id = video_lectures.session_id
                  AND public.has_approved_course_access(m.course_id)
            )
        )
    );

DROP POLICY IF EXISTS "Staff and assigned instructors manage video lectures" ON public.video_lectures;
CREATE POLICY "Staff and assigned instructors manage video lectures"
    ON public.video_lectures FOR ALL
    TO authenticated
    USING (
        public.is_admin()
        OR public.has_permission('edit_course_content')
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = video_lectures.session_id
              AND public.is_assigned_instructor(m.course_id)
        )
    )
    WITH CHECK (
        public.is_admin()
        OR public.has_permission('edit_course_content')
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = video_lectures.session_id
              AND public.is_assigned_instructor(m.course_id)
        )
    );

CREATE POLICY "Learning materials select policy"
    ON public.learning_materials FOR SELECT
    USING (
        public.is_admin()
        OR public.has_permission('view_courses')
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() <> 2
            AND public.has_approved_course_access(course_id)
        )
    );

DROP POLICY IF EXISTS "Staff and assigned instructors manage learning materials" ON public.learning_materials;
CREATE POLICY "Staff and assigned instructors manage learning materials"
    ON public.learning_materials FOR ALL
    TO authenticated
    USING (
        public.is_admin()
        OR public.has_permission('edit_course_content')
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_admin()
        OR public.has_permission('edit_course_content')
        OR public.is_assigned_instructor(course_id)
    );

-- 13. EXAMINATIONS, EXAM QUESTIONS, QUIZZES, QUIZ QUESTIONS & ASSIGNMENTS RLS
CREATE POLICY "Examinations select policy"
    ON public.examinations FOR SELECT
    USING (
        public.is_admin()
        OR public.has_permission('view_courses')
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() <> 2
            AND is_published = TRUE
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

CREATE POLICY "Admins and assigned instructors manage examinations"
    ON public.examinations FOR ALL
    TO authenticated
    USING (public.is_admin() OR public.is_assigned_instructor(course_id))
    WITH CHECK (public.is_admin() OR public.is_assigned_instructor(course_id));

CREATE POLICY "Exam questions select policy"
    ON public.exam_questions FOR SELECT
    TO authenticated
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_questions.exam_id
              AND public.is_assigned_instructor(e.course_id)
        )
    );

CREATE POLICY "Admins and assigned instructors manage exam questions"
    ON public.exam_questions FOR ALL
    TO authenticated
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_questions.exam_id
              AND public.is_assigned_instructor(e.course_id)
        )
    )
    WITH CHECK (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_questions.exam_id
              AND public.is_assigned_instructor(e.course_id)
        )
    );

CREATE POLICY "Quizzes select policy"
    ON public.quizzes FOR SELECT
    USING (
        public.is_admin()
        OR public.has_permission('view_courses')
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = quizzes.module_id
              AND public.is_assigned_instructor(m.course_id)
        )
        OR (
            public.my_role_level() <> 2
            AND EXISTS (
                SELECT 1 FROM public.modules m
                WHERE m.id = quizzes.module_id
                  AND m.is_published = TRUE
                  AND public.has_approved_course_access(m.course_id)
            )
        )
    );

CREATE POLICY "Admins and assigned instructors manage quizzes"
    ON public.quizzes FOR ALL
    TO authenticated
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = quizzes.module_id
              AND public.is_assigned_instructor(m.course_id)
        )
    )
    WITH CHECK (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = quizzes.module_id
              AND public.is_assigned_instructor(m.course_id)
        )
    );

CREATE POLICY "Quiz questions select policy"
    ON public.quiz_questions FOR SELECT
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            JOIN public.modules m ON m.id = q.module_id
            WHERE q.id = quiz_questions.quiz_id
              AND public.is_assigned_instructor(m.course_id)
        )
        OR (
            public.my_role_level() <> 2
            AND EXISTS (
                SELECT 1 FROM public.quizzes q
                JOIN public.modules m ON m.id = q.module_id
                WHERE q.id = quiz_questions.quiz_id
                  AND m.is_published = TRUE
                  AND public.has_approved_course_access(m.course_id)
            )
        )
    );

CREATE POLICY "Admins and assigned instructors manage quiz questions"
    ON public.quiz_questions FOR ALL
    TO authenticated
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            JOIN public.modules m ON m.id = q.module_id
            WHERE q.id = quiz_questions.quiz_id
              AND public.is_assigned_instructor(m.course_id)
        )
    )
    WITH CHECK (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            JOIN public.modules m ON m.id = q.module_id
            WHERE q.id = quiz_questions.quiz_id
              AND public.is_assigned_instructor(m.course_id)
        )
    );

CREATE POLICY "Assignments select policy"
    ON public.assignments FOR SELECT
    USING (
        public.is_admin()
        OR public.has_permission('view_courses')
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() <> 2
            AND is_published = TRUE
            AND public.has_approved_course_access(course_id)
        )
    );

CREATE POLICY "Admins and assigned instructors manage assignments"
    ON public.assignments FOR ALL
    TO authenticated
    USING (public.is_admin() OR public.is_assigned_instructor(course_id))
    WITH CHECK (public.is_admin() OR public.is_assigned_instructor(course_id));

CREATE POLICY "Assignment questions select policy"
    ON public.assignment_questions FOR SELECT
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_questions.assignment_id
              AND public.is_assigned_instructor(a.course_id)
        )
        OR (
            public.my_role_level() <> 2
            AND EXISTS (
                SELECT 1 FROM public.assignments a
                WHERE a.id = assignment_questions.assignment_id
                  AND a.is_published = TRUE
                  AND public.has_approved_course_access(a.course_id)
            )
        )
    );

CREATE POLICY "Admins and assigned instructors manage assignment questions"
    ON public.assignment_questions FOR ALL
    TO authenticated
    USING (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_questions.assignment_id
              AND public.is_assigned_instructor(a.course_id)
        )
    )
    WITH CHECK (
        public.is_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_questions.assignment_id
              AND public.is_assigned_instructor(a.course_id)
        )
    );

-- 14. RECREATE REMAINING ADMIN POLICIES DROPPED FOR ENUM ALTER
CREATE POLICY "Live sessions select policy"
    ON public.live_sessions FOR SELECT
    USING (
        public.is_admin()
        OR public.is_assigned_instructor(course_id)
        OR is_published = TRUE
    );

CREATE POLICY "Admins manage live sessions"
    ON public.live_sessions FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "Course enrollments select policy"
    ON public.course_enrollments FOR SELECT
    USING (
        public.is_admin()
        OR student_id = auth.uid()
        OR public.is_assigned_instructor(course_id)
    );

CREATE POLICY "Students and admins insert course enrollments"
    ON public.course_enrollments FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin() OR student_id = auth.uid());

CREATE POLICY "Admins manage course enrollments"
    ON public.course_enrollments FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "Payments select policy"
    ON public.payments FOR SELECT
    USING (public.is_admin() OR student_id = auth.uid());

CREATE POLICY "Students submit payments"
    ON public.payments FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin() OR student_id = auth.uid());

CREATE POLICY "Admins manage payments"
    ON public.payments FOR UPDATE
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "Certificates select policy"
    ON public.certificates FOR SELECT
    USING (TRUE);

CREATE POLICY "Admins manage certificates"
    ON public.certificates FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "Admins upload certificate templates"
    ON storage.objects FOR ALL
    TO authenticated
    USING (bucket_id = 'certificate-templates' AND public.is_admin())
    WITH CHECK (bucket_id = 'certificate-templates' AND public.is_admin());
