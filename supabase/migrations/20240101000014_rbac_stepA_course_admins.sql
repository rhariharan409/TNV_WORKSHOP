-- ==============================================================================
-- TNV WORKSHOP — RBAC STEP A: SINGLE MASTER ADMIN, COURSE_ADMINS, RPCs & SCOPED RLS
-- Migration: 20240101000014_rbac_stepA_course_admins.sql
--
-- Hierarchy: master_admin (6) > super_admin (5) > admin (4) > instructor (2) > student (1)
-- (admin_assistant enum value preserved in DB, hidden in UI)
-- ==============================================================================

-- 1. ENFORCE SINGLE MASTER ADMIN VIA UNIQUE PARTIAL INDEX
-- master_admin is assigned only via direct SQL, never by the application.
CREATE UNIQUE INDEX IF NOT EXISTS unique_single_master_admin
    ON public.profiles ((role))
    WHERE role = 'master_admin'::public.user_role;

-- 2. CREATE course_admins TABLE
CREATE TABLE IF NOT EXISTS public.course_admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_course_admin UNIQUE (course_id, admin_id)
);

CREATE INDEX IF NOT EXISTS idx_course_admins_course ON public.course_admins(course_id);
CREATE INDEX IF NOT EXISTS idx_course_admins_admin ON public.course_admins(admin_id);

ALTER TABLE public.course_admins ENABLE ROW LEVEL SECURITY;

-- 3. BACKFILL course_admins: Every existing admin gets every existing course
INSERT INTO public.course_admins (course_id, admin_id)
SELECT c.id, p.id
FROM public.courses c
CROSS JOIN public.profiles p
WHERE p.role = 'admin'::public.user_role
ON CONFLICT (course_id, admin_id) DO NOTHING;

-- Auto-assign course creator into course_admins if created by an admin (level 4)
CREATE OR REPLACE FUNCTION public.auto_assign_creator_course_admin()
RETURNS TRIGGER AS $$
DECLARE
    v_creator_id UUID;
    v_creator_role public.user_role;
BEGIN
    v_creator_id := COALESCE(NEW.created_by, auth.uid());
    IF v_creator_id IS NOT NULL THEN
        SELECT role INTO v_creator_role FROM public.profiles WHERE id = v_creator_id;
        IF v_creator_role = 'admin'::public.user_role THEN
            INSERT INTO public.course_admins (course_id, admin_id, assigned_by)
            VALUES (NEW.id, v_creator_id, v_creator_id)
            ON CONFLICT (course_id, admin_id) DO NOTHING;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_auto_assign_creator_course_admin ON public.courses;
CREATE TRIGGER trg_auto_assign_creator_course_admin
    AFTER INSERT ON public.courses
    FOR EACH ROW
    EXECUTE FUNCTION public.auto_assign_creator_course_admin();

-- 4. HELPER FUNCTION: is_assigned_admin(course_id)
-- super_admin (5) and master_admin (6) return TRUE for all courses.
-- admin (4) returns TRUE only if course_id is in their course_admins rows.
CREATE OR REPLACE FUNCTION public.is_assigned_admin(p_course_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    v_level SMALLINT;
BEGIN
    v_level := public.my_role_level();
    IF v_level >= 5 THEN
        RETURN TRUE;
    END IF;
    IF v_level = 4 AND p_course_id IS NOT NULL THEN
        RETURN EXISTS (
            SELECT 1
            FROM public.course_admins ca
            WHERE ca.course_id = p_course_id
              AND ca.admin_id = auth.uid()
        );
    END IF;
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.is_assigned_admin(UUID) TO authenticated;

-- 5. SECURITY DEFINER RPCs FOR ROLE & COURSE-ADMIN MANAGEMENT
-- 5a. assign_role(target_user_id, new_role)
CREATE OR REPLACE FUNCTION public.assign_role(
    target_user_id UUID,
    new_role TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_caller_id UUID;
    v_caller_level SMALLINT;
    v_target_level SMALLINT;
    v_new_role_enum public.user_role;
    v_new_level SMALLINT;
BEGIN
    v_caller_id := auth.uid();
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: Authentication required.';
    END IF;

    v_caller_level := public.my_role_level();
    IF v_caller_level < 4 THEN
        RAISE EXCEPTION 'Forbidden: Insufficient privileges to assign roles.';
    END IF;

    IF target_user_id IS NULL THEN
        RAISE EXCEPTION 'Target user ID is required.';
    END IF;

    IF target_user_id = v_caller_id THEN
        RAISE EXCEPTION 'Forbidden: You cannot change or assign your own role.';
    END IF;

    -- Allowed assignable roles: super_admin, admin, instructor (never master_admin)
    IF new_role NOT IN ('super_admin', 'admin', 'instructor') THEN
        RAISE EXCEPTION 'Invalid role "%". Allowed values are super_admin, admin, or instructor.', new_role;
    END IF;

    v_new_role_enum := new_role::public.user_role;
    v_new_level := public.role_to_level(v_new_role_enum);

    SELECT COALESCE(role_level, public.role_to_level(role))
    INTO v_target_level
    FROM public.profiles
    WHERE id = target_user_id;

    IF v_target_level IS NULL THEN
        RAISE EXCEPTION 'Target user profile not found.';
    END IF;

    -- Caller must be strictly above target's current role AND strictly above new_role
    IF v_caller_level <= v_target_level THEN
        RAISE EXCEPTION 'Forbidden: You can only assign roles to users strictly below your own level.';
    END IF;

    IF v_caller_level <= v_new_level THEN
        RAISE EXCEPTION 'Forbidden: You can only assign roles strictly below your own role level.';
    END IF;

    UPDATE public.profiles
    SET role = v_new_role_enum,
        role_level = v_new_level,
        updated_at = timezone('utc'::text, now())
    WHERE id = target_user_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'user_id', target_user_id,
        'role', new_role,
        'role_level', v_new_level
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5b. revoke_role(target_user_id)
CREATE OR REPLACE FUNCTION public.revoke_role(
    target_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_caller_id UUID;
    v_caller_level SMALLINT;
    v_target_level SMALLINT;
    v_target_role public.user_role;
    v_remaining INT := 0;
BEGIN
    v_caller_id := auth.uid();
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: Authentication required.';
    END IF;

    v_caller_level := public.my_role_level();
    IF v_caller_level < 4 THEN
        RAISE EXCEPTION 'Forbidden: Insufficient privileges to revoke roles.';
    END IF;

    IF target_user_id IS NULL THEN
        RAISE EXCEPTION 'Target user ID is required.';
    END IF;

    IF target_user_id = v_caller_id THEN
        RAISE EXCEPTION 'Forbidden: You cannot revoke your own role.';
    END IF;

    SELECT role, COALESCE(role_level, public.role_to_level(role))
    INTO v_target_role, v_target_level
    FROM public.profiles
    WHERE id = target_user_id;

    IF v_target_level IS NULL THEN
        RAISE EXCEPTION 'Target user profile not found.';
    END IF;

    -- Caller must be strictly above target's current role
    IF v_caller_level <= v_target_level THEN
        RAISE EXCEPTION 'Forbidden: You can only revoke roles strictly below your own level.';
    END IF;

    IF v_caller_level >= 5 THEN
        -- Super Admin / Master Admin: full revocation of all course assignments & role back to student
        DELETE FROM public.course_admins WHERE admin_id = target_user_id;
        DELETE FROM public.course_instructors WHERE instructor_id = target_user_id;

        UPDATE public.profiles
        SET role = 'student'::public.user_role,
            role_level = 1,
            updated_at = timezone('utc'::text, now())
        WHERE id = target_user_id;

        RETURN jsonb_build_object(
            'success', TRUE,
            'user_id', target_user_id,
            'role', 'student',
            'role_level', 1,
            'role_revoked', TRUE,
            'remaining_courses', 0
        );
    ELSE
        -- Admin (level 4): remove instructor only from courses in this admin's course_admins;
        -- change role back to student only if no courses remain outside this admin's courses.
        DELETE FROM public.course_instructors ci
        WHERE ci.instructor_id = target_user_id
          AND ci.course_id IN (
              SELECT ca.course_id
              FROM public.course_admins ca
              WHERE ca.admin_id = v_caller_id
          );

        SELECT COUNT(*) INTO v_remaining
        FROM public.course_instructors ci
        WHERE ci.instructor_id = target_user_id;

        IF v_remaining = 0 THEN
            UPDATE public.profiles
            SET role = 'student'::public.user_role,
                role_level = 1,
                updated_at = timezone('utc'::text, now())
            WHERE id = target_user_id;

            RETURN jsonb_build_object(
                'success', TRUE,
                'user_id', target_user_id,
                'role', 'student',
                'role_level', 1,
                'role_revoked', TRUE,
                'remaining_courses', 0
            );
        ELSE
            RETURN jsonb_build_object(
                'success', TRUE,
                'user_id', target_user_id,
                'role', v_target_role::text,
                'role_level', v_target_level,
                'role_revoked', FALSE,
                'remaining_courses', v_remaining
            );
        END IF;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5c. assign_admin_to_course(course_id, admin_id)
CREATE OR REPLACE FUNCTION public.assign_admin_to_course(
    course_id UUID,
    admin_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_caller_level SMALLINT;
    v_target_role public.user_role;
BEGIN
    v_caller_level := public.my_role_level();
    IF v_caller_level < 5 THEN
        RAISE EXCEPTION 'Forbidden: Only super_admin or master_admin can assign admins to courses.';
    END IF;

    IF course_id IS NULL OR admin_id IS NULL THEN
        RAISE EXCEPTION 'course_id and admin_id are required.';
    END IF;

    SELECT role INTO v_target_role FROM public.profiles WHERE id = admin_id;
    IF v_target_role IS NULL THEN
        RAISE EXCEPTION 'Target admin profile not found.';
    END IF;
    IF v_target_role <> 'admin'::public.user_role THEN
        RAISE EXCEPTION 'Target user must have the admin role before course assignment.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = course_id) THEN
        RAISE EXCEPTION 'Course not found.';
    END IF;

    INSERT INTO public.course_admins (course_id, admin_id, assigned_by)
    VALUES (course_id, admin_id, auth.uid())
    ON CONFLICT (course_id, admin_id) DO NOTHING;

    RETURN jsonb_build_object(
        'success', TRUE,
        'course_id', course_id,
        'admin_id', admin_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5d. unassign_admin_from_course(course_id, admin_id)
CREATE OR REPLACE FUNCTION public.unassign_admin_from_course(
    course_id UUID,
    admin_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_caller_level SMALLINT;
BEGIN
    v_caller_level := public.my_role_level();
    IF v_caller_level < 5 THEN
        RAISE EXCEPTION 'Forbidden: Only super_admin or master_admin can unassign admins from courses.';
    END IF;

    DELETE FROM public.course_admins ca
    WHERE ca.course_id = unassign_admin_from_course.course_id
      AND ca.admin_id = unassign_admin_from_course.admin_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'course_id', course_id,
        'admin_id', admin_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.assign_role(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_role(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_admin_to_course(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unassign_admin_from_course(UUID, UUID) TO authenticated;

-- 6. COURSE_ADMINS RLS
DROP POLICY IF EXISTS "Course admins readable by owner or upper admin" ON public.course_admins;
CREATE POLICY "Course admins readable by owner or upper admin"
    ON public.course_admins FOR SELECT
    TO authenticated
    USING (
        admin_id = auth.uid()
        OR public.is_super_admin()
    );

DROP POLICY IF EXISTS "Super admin and master admin manage course_admins" ON public.course_admins;
CREATE POLICY "Super admin and master admin manage course_admins"
    ON public.course_admins FOR ALL
    TO authenticated
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- 7. ENFORCE DB RULE: Admins may assign instructors ONLY to courses in their own course_admins
DROP POLICY IF EXISTS "Course instructors readable by owner or staff" ON public.course_instructors;
CREATE POLICY "Course instructors readable by owner or staff"
    ON public.course_instructors FOR SELECT
    TO authenticated
    USING (
        instructor_id = auth.uid()
        OR public.is_super_admin()
        OR public.is_assigned_admin(course_id)
    );

DROP POLICY IF EXISTS "Admins manage course instructors" ON public.course_instructors;
CREATE POLICY "Admins manage course instructors"
    ON public.course_instructors FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR (public.my_role_level() = 4 AND public.is_assigned_admin(course_id))
    )
    WITH CHECK (
        public.is_super_admin()
        OR (public.my_role_level() = 4 AND public.is_assigned_admin(course_id))
    );

-- Scope course_assignment_requests so admin (level 4) sees/reviews only their courses
DROP POLICY IF EXISTS "Users can read own course assignment requests or admins read all" ON public.course_assignment_requests;
CREATE POLICY "Users can read own course assignment requests or admins read all"
    ON public.course_assignment_requests FOR SELECT
    TO authenticated
    USING (
        auth.uid() = instructor_id
        OR public.is_super_admin()
        OR (public.my_role_level() = 4 AND (course_id IS NULL OR public.is_assigned_admin(course_id)))
    );

DROP POLICY IF EXISTS "Admins can update course assignment requests" ON public.course_assignment_requests;
CREATE POLICY "Admins can update course assignment requests"
    ON public.course_assignment_requests FOR UPDATE
    TO authenticated
    USING (
        public.is_super_admin()
        OR (public.my_role_level() = 4 AND (course_id IS NULL OR public.is_assigned_admin(course_id)))
    )
    WITH CHECK (
        public.is_super_admin()
        OR (public.my_role_level() = 4 AND (course_id IS NULL OR public.is_assigned_admin(course_id)))
    );

-- 8. SCOPED ADMIN RLS ON COURSES & ALL COURSE CONTENT / STUDENT ACTIVITY TABLES
-- Admin (level 4): ONLY courses in course_admins.
-- Super Admin (5) & Master Admin (6): full access.
-- Instructor (2) & Student (1): policies preserved.

-- 8a. COURSES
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
            AND (status = 'published' OR status = 'active' OR status IS NULL)
        )
    );

DROP POLICY IF EXISTS "Admins manage all courses" ON public.courses;
CREATE POLICY "Admins manage all courses"
    ON public.courses FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins update courses" ON public.courses;
CREATE POLICY "Admins update courses"
    ON public.courses FOR UPDATE
    TO authenticated
    USING (public.is_super_admin() OR public.is_assigned_admin(id))
    WITH CHECK (public.is_super_admin() OR public.is_assigned_admin(id));

DROP POLICY IF EXISTS "Admins delete courses" ON public.courses;
CREATE POLICY "Admins delete courses"
    ON public.courses FOR DELETE
    TO authenticated
    USING (public.is_super_admin() OR public.is_assigned_admin(id));

-- 8b. MODULES
DROP POLICY IF EXISTS "Modules select policy" ON public.modules;
CREATE POLICY "Modules select policy"
    ON public.modules FOR SELECT
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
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
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    );

-- 8c. SESSIONS
DROP POLICY IF EXISTS "Sessions select policy" ON public.sessions;
CREATE POLICY "Sessions select policy"
    ON public.sessions FOR SELECT
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = sessions.module_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
        OR (
            public.my_role_level() NOT IN (2, 4)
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
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = sessions.module_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.modules m
            WHERE m.id = sessions.module_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
    );

-- 8d. VIDEO LECTURES
DROP POLICY IF EXISTS "Video lectures select policy" ON public.video_lectures;
CREATE POLICY "Video lectures select policy"
    ON public.video_lectures FOR SELECT
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = video_lectures.session_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
        OR (
            public.my_role_level() NOT IN (2, 4)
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
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = video_lectures.session_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = video_lectures.session_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
    );

-- 8e. LEARNING MATERIALS
DROP POLICY IF EXISTS "Learning materials select policy" ON public.learning_materials;
CREATE POLICY "Learning materials select policy"
    ON public.learning_materials FOR SELECT
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND public.has_approved_course_access(course_id)
        )
    );

DROP POLICY IF EXISTS "Staff and assigned instructors manage learning materials" ON public.learning_materials;
CREATE POLICY "Staff and assigned instructors manage learning materials"
    ON public.learning_materials FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    );

-- 8f. ASSIGNMENTS, ASSIGNMENT QUESTIONS & SUBMISSIONS
DROP POLICY IF EXISTS "Assignments select policy" ON public.assignments;
CREATE POLICY "Assignments select policy"
    ON public.assignments FOR SELECT
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND is_published = TRUE
            AND public.has_approved_course_access(course_id)
        )
    );

DROP POLICY IF EXISTS "Admins and assigned instructors manage assignments" ON public.assignments;
CREATE POLICY "Admins and assigned instructors manage assignments"
    ON public.assignments FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    );

DROP POLICY IF EXISTS "Assignment questions select policy" ON public.assignment_questions;
CREATE POLICY "Assignment questions select policy"
    ON public.assignment_questions FOR SELECT
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_questions.assignment_id
              AND (public.is_assigned_admin(a.course_id) OR public.is_assigned_instructor(a.course_id))
        )
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND EXISTS (
                SELECT 1 FROM public.assignments a
                WHERE a.id = assignment_questions.assignment_id
                  AND a.is_published = TRUE
                  AND public.has_approved_course_access(a.course_id)
            )
        )
    );

DROP POLICY IF EXISTS "Admins and assigned instructors manage assignment questions" ON public.assignment_questions;
CREATE POLICY "Admins and assigned instructors manage assignment questions"
    ON public.assignment_questions FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_questions.assignment_id
              AND (public.is_assigned_admin(a.course_id) OR public.is_assigned_instructor(a.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_questions.assignment_id
              AND (public.is_assigned_admin(a.course_id) OR public.is_assigned_instructor(a.course_id))
        )
    );

DROP POLICY IF EXISTS "Assignment submissions visible by owner or admin" ON public.assignment_submissions;
CREATE POLICY "Assignment submissions visible by owner or admin"
    ON public.assignment_submissions FOR SELECT
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_submissions.assignment_id
              AND (public.is_assigned_admin(a.course_id) OR public.is_assigned_instructor(a.course_id))
        )
    );

DROP POLICY IF EXISTS "Admins can evaluate assignment submissions" ON public.assignment_submissions;
CREATE POLICY "Admins can evaluate assignment submissions"
    ON public.assignment_submissions FOR UPDATE
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_submissions.assignment_id
              AND (public.is_assigned_admin(a.course_id) OR public.is_assigned_instructor(a.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.assignments a
            WHERE a.id = assignment_submissions.assignment_id
              AND (public.is_assigned_admin(a.course_id) OR public.is_assigned_instructor(a.course_id))
        )
    );

-- 8g. QUIZZES, QUIZ QUESTIONS, QUIZ ATTEMPTS & QUIZ ANSWERS
DROP POLICY IF EXISTS "Quizzes select policy" ON public.quizzes;
CREATE POLICY "Quizzes select policy"
    ON public.quizzes FOR SELECT
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND EXISTS (
                SELECT 1 FROM public.modules m
                WHERE m.id = quizzes.module_id
                  AND m.is_published = TRUE
                  AND public.has_approved_course_access(m.course_id)
            )
        )
    );

DROP POLICY IF EXISTS "Admins and assigned instructors manage quizzes" ON public.quizzes;
CREATE POLICY "Admins and assigned instructors manage quizzes"
    ON public.quizzes FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    );

DROP POLICY IF EXISTS "Quiz questions select policy" ON public.quiz_questions;
CREATE POLICY "Quiz questions select policy"
    ON public.quiz_questions FOR SELECT
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            WHERE q.id = quiz_questions.quiz_id
              AND (public.is_assigned_admin(q.course_id) OR public.is_assigned_instructor(q.course_id))
        )
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND EXISTS (
                SELECT 1 FROM public.quizzes q
                JOIN public.modules m ON m.id = q.module_id
                WHERE q.id = quiz_questions.quiz_id
                  AND m.is_published = TRUE
                  AND public.has_approved_course_access(m.course_id)
            )
        )
    );

DROP POLICY IF EXISTS "Admins and assigned instructors manage quiz questions" ON public.quiz_questions;
CREATE POLICY "Admins and assigned instructors manage quiz questions"
    ON public.quiz_questions FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            WHERE q.id = quiz_questions.quiz_id
              AND (public.is_assigned_admin(q.course_id) OR public.is_assigned_instructor(q.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            WHERE q.id = quiz_questions.quiz_id
              AND (public.is_assigned_admin(q.course_id) OR public.is_assigned_instructor(q.course_id))
        )
    );

DROP POLICY IF EXISTS "Quiz attempts viewable by owner or admin" ON public.quiz_attempts;
CREATE POLICY "Quiz attempts viewable by owner or admin"
    ON public.quiz_attempts FOR SELECT
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            WHERE q.id = quiz_attempts.quiz_id
              AND (public.is_assigned_admin(q.course_id) OR public.is_assigned_instructor(q.course_id))
        )
    );

DROP POLICY IF EXISTS "Admins manage quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Admins manage quiz attempts"
    ON public.quiz_attempts FOR ALL
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            WHERE q.id = quiz_attempts.quiz_id
              AND public.is_assigned_admin(q.course_id)
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.quizzes q
            WHERE q.id = quiz_attempts.quiz_id
              AND public.is_assigned_admin(q.course_id)
        )
    );

DROP POLICY IF EXISTS "Quiz answers viewable by owner or admin" ON public.quiz_answers;
CREATE POLICY "Quiz answers viewable by owner or admin"
    ON public.quiz_answers FOR SELECT
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.quiz_attempts qa
            JOIN public.quizzes q ON q.id = qa.quiz_id
            WHERE qa.id = quiz_answers.attempt_id
              AND (
                  qa.student_id = auth.uid()
                  OR public.is_assigned_admin(q.course_id)
                  OR public.is_assigned_instructor(q.course_id)
              )
        )
    );

-- 8h. EXAMINATIONS, EXAM QUESTIONS, EXAM ATTEMPTS & EXAM ANSWERS
DROP POLICY IF EXISTS "Examinations select policy" ON public.examinations;
CREATE POLICY "Examinations select policy"
    ON public.examinations FOR SELECT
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
                    SELECT 1 FROM public.course_enrollments
                    WHERE course_id = examinations.course_id
                      AND student_id = auth.uid()
                      AND status IN ('active', 'completed', 'enrolled')
                )
            )
        )
    );

DROP POLICY IF EXISTS "Admins and assigned instructors manage examinations" ON public.examinations;
CREATE POLICY "Admins and assigned instructors manage examinations"
    ON public.examinations FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    );

DROP POLICY IF EXISTS "Exam questions select policy" ON public.exam_questions;
CREATE POLICY "Exam questions select policy"
    ON public.exam_questions FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_questions.exam_id
              AND (public.is_assigned_admin(e.course_id) OR public.is_assigned_instructor(e.course_id))
        )
    );

DROP POLICY IF EXISTS "Admins and assigned instructors manage exam questions" ON public.exam_questions;
CREATE POLICY "Admins and assigned instructors manage exam questions"
    ON public.exam_questions FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_questions.exam_id
              AND (public.is_assigned_admin(e.course_id) OR public.is_assigned_instructor(e.course_id))
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_questions.exam_id
              AND (public.is_assigned_admin(e.course_id) OR public.is_assigned_instructor(e.course_id))
        )
    );

DROP POLICY IF EXISTS "Exam attempts viewable by owner or admin" ON public.exam_attempts;
CREATE POLICY "Exam attempts viewable by owner or admin"
    ON public.exam_attempts FOR SELECT
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_attempts.exam_id
              AND (public.is_assigned_admin(e.course_id) OR public.is_assigned_instructor(e.course_id))
        )
    );

DROP POLICY IF EXISTS "Admins can manage exam attempts" ON public.exam_attempts;
CREATE POLICY "Admins can manage exam attempts"
    ON public.exam_attempts FOR UPDATE
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_attempts.exam_id
              AND public.is_assigned_admin(e.course_id)
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.examinations e
            WHERE e.id = exam_attempts.exam_id
              AND public.is_assigned_admin(e.course_id)
        )
    );

DROP POLICY IF EXISTS "Exam answers viewable by owner or admin" ON public.exam_answers;
CREATE POLICY "Exam answers viewable by owner or admin"
    ON public.exam_answers FOR SELECT
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.exam_attempts ea
            JOIN public.examinations e ON e.id = ea.exam_id
            WHERE ea.id = exam_answers.attempt_id
              AND (
                  ea.student_id = auth.uid()
                  OR public.is_assigned_admin(e.course_id)
                  OR public.is_assigned_instructor(e.course_id)
              )
        )
    );

-- 8i. LIVE SESSIONS & ATTENDANCE
DROP POLICY IF EXISTS "Live sessions select policy" ON public.live_sessions;
CREATE POLICY "Live sessions select policy"
    ON public.live_sessions FOR SELECT
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (public.my_role_level() NOT IN (2, 4) AND is_published = TRUE)
    );

DROP POLICY IF EXISTS "Admins manage live sessions" ON public.live_sessions;
CREATE POLICY "Admins manage live sessions"
    ON public.live_sessions FOR ALL
    TO authenticated
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    )
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    );

DROP POLICY IF EXISTS "Attendance viewable by student or admin" ON public.attendance;
CREATE POLICY "Attendance viewable by student or admin"
    ON public.attendance FOR SELECT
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

-- 8j. CERTIFICATES
DROP POLICY IF EXISTS "Certificates select policy" ON public.certificates;
CREATE POLICY "Certificates select policy"
    ON public.certificates FOR SELECT
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (public.my_role_level() <> 4 AND student_id = auth.uid())
    );

DROP POLICY IF EXISTS "Admins manage certificates" ON public.certificates;
CREATE POLICY "Admins manage certificates"
    ON public.certificates FOR ALL
    TO authenticated
    USING (public.is_super_admin() OR public.is_assigned_admin(course_id))
    WITH CHECK (public.is_super_admin() OR public.is_assigned_admin(course_id));

-- 8k. COURSE ENROLLMENTS
DROP POLICY IF EXISTS "Course enrollments select policy" ON public.course_enrollments;
CREATE POLICY "Course enrollments select policy"
    ON public.course_enrollments FOR SELECT
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
    );

DROP POLICY IF EXISTS "Students and admins insert course enrollments" ON public.course_enrollments;
CREATE POLICY "Students and admins insert course enrollments"
    ON public.course_enrollments FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR student_id = auth.uid()
    );

DROP POLICY IF EXISTS "Admins manage course enrollments" ON public.course_enrollments;
CREATE POLICY "Admins manage course enrollments"
    ON public.course_enrollments FOR ALL
    TO authenticated
    USING (public.is_super_admin() OR public.is_assigned_admin(course_id))
    WITH CHECK (public.is_super_admin() OR public.is_assigned_admin(course_id));

-- 8l. STUDENT ACTIVITY: SESSION PROGRESS, PROJECTS, PROJECT SUBMISSIONS & ACTIVITY LOGS
DROP POLICY IF EXISTS "Students manage their own progress" ON public.session_progress;
DROP POLICY IF EXISTS "Session progress select policy" ON public.session_progress;
CREATE POLICY "Session progress select policy"
    ON public.session_progress FOR SELECT
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = session_progress.session_id
              AND (public.is_assigned_admin(m.course_id) OR public.is_assigned_instructor(m.course_id))
        )
    );

DROP POLICY IF EXISTS "Students manage own session progress" ON public.session_progress;
CREATE POLICY "Students manage own session progress"
    ON public.session_progress FOR ALL
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = session_progress.session_id
              AND public.is_assigned_admin(m.course_id)
        )
    )
    WITH CHECK (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.sessions s
            JOIN public.modules m ON m.id = s.module_id
            WHERE s.id = session_progress.session_id
              AND public.is_assigned_admin(m.course_id)
        )
    );

DROP POLICY IF EXISTS "Projects viewable by approved students" ON public.projects;
CREATE POLICY "Projects viewable by approved students"
    ON public.projects FOR SELECT
    USING (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR public.is_assigned_instructor(course_id)
        OR (
            public.my_role_level() NOT IN (2, 4)
            AND is_published = TRUE
            AND public.has_approved_course_access(course_id)
        )
    );

DROP POLICY IF EXISTS "Admins manage projects" ON public.projects;
CREATE POLICY "Admins manage projects"
    ON public.projects FOR ALL
    TO authenticated
    USING (public.is_super_admin() OR public.is_assigned_admin(course_id))
    WITH CHECK (public.is_super_admin() OR public.is_assigned_admin(course_id));

DROP POLICY IF EXISTS "Project submissions viewable by owner or admin" ON public.project_submissions;
CREATE POLICY "Project submissions viewable by owner or admin"
    ON public.project_submissions FOR SELECT
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.projects p
            WHERE p.id = project_submissions.project_id
              AND (public.is_assigned_admin(p.course_id) OR public.is_assigned_instructor(p.course_id))
        )
    );

DROP POLICY IF EXISTS "Admins can evaluate project submissions" ON public.project_submissions;
CREATE POLICY "Admins can evaluate project submissions"
    ON public.project_submissions FOR UPDATE
    USING (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.projects p
            WHERE p.id = project_submissions.project_id
              AND public.is_assigned_admin(p.course_id)
        )
    )
    WITH CHECK (
        public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.projects p
            WHERE p.id = project_submissions.project_id
              AND public.is_assigned_admin(p.course_id)
        )
    );

DROP POLICY IF EXISTS "Activity logs viewable by owner or admin" ON public.activity_logs;
CREATE POLICY "Activity logs viewable by owner or admin"
    ON public.activity_logs FOR SELECT
    USING (
        user_id = auth.uid()
        OR public.is_super_admin()
        OR (
            public.my_role_level() = 4
            AND EXISTS (
                SELECT 1
                FROM public.course_enrollments ce
                JOIN public.course_admins ca ON ca.course_id = ce.course_id
                WHERE ce.student_id = activity_logs.user_id
                  AND ca.admin_id = auth.uid()
            )
        )
    );
