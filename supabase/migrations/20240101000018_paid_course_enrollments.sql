-- ==============================================================================
-- Migration: 20240101000018_paid_course_enrollments.sql
-- Purpose  : Paid course purchase flow with manual UPI verification, private
--            payment-proofs storage bucket, enrollments.view/approve permissions,
--            role-scoped notifications, and strict RLS enforcement.
-- Safe to re-run: Uses IF NOT EXISTS, DROP POLICY IF EXISTS, CREATE OR REPLACE,
--                 and ON CONFLICT DO NOTHING / conditional UPSERT.
-- Dependencies (from 000000..000017):
--   - public.payment_status, public.notification_type, public.user_role
--   - public.courses, public.course_enrollments, public.payments
--   - public.notifications, public.admin_settings, public.profiles
--   - public.course_admins, public.course_instructors, public.role_permissions
--   - public.is_super_admin(), public.is_assigned_admin(UUID),
--     public.is_assigned_instructor(UUID), public.has_permission(TEXT)
-- ==============================================================================

-- Note: public.payment_status enum values are added in 20240101000017b_payment_enum_values.sql

-- 1. Ensure courses has pricing & course overview columns
ALTER TABLE public.courses
    ADD COLUMN IF NOT EXISTS is_paid BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS what_you_will_learn TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN IF NOT EXISTS course_code TEXT;

-- 3. Extend public.payments for direct paid-course purchases (preserving workshop payments)
ALTER TABLE public.payments
    ALTER COLUMN enrollment_id DROP NOT NULL;

ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS course_enrollment_id UUID REFERENCES public.course_enrollments(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS utr TEXT,
    ADD COLUMN IF NOT EXISTS proof_path TEXT,
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
    ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

DROP INDEX IF EXISTS public.idx_payments_course;
CREATE INDEX IF NOT EXISTS idx_payments_course ON public.payments(course_id);

DROP INDEX IF EXISTS public.idx_payments_course_enrollment;
CREATE INDEX IF NOT EXISTS idx_payments_course_enrollment ON public.payments(course_enrollment_id);

-- Block duplicate UTRs across non-rejected payments (uses immutable enum comparison)
DROP INDEX IF EXISTS public.unique_payments_nonrejected_utr;
CREATE UNIQUE INDEX IF NOT EXISTS unique_payments_nonrejected_utr
    ON public.payments (UPPER(TRIM(utr)))
    WHERE utr IS NOT NULL AND TRIM(utr) <> '' AND status <> 'rejected'::public.payment_status;

-- Block duplicate pending payments for the same course & student (uses immutable enum comparison)
DROP INDEX IF EXISTS public.unique_payments_pending_course_student;
CREATE UNIQUE INDEX IF NOT EXISTS unique_payments_pending_course_student
    ON public.payments (course_id, student_id)
    WHERE course_id IS NOT NULL AND status = 'pending'::public.payment_status;

-- 4. Seed RBAC permissions for Paid Course Enrollments
--    Instructors can view only (enrollments.view).
--    Admins, Super Admins, and Master Admin can view + approve/reject (enrollments.approve).
INSERT INTO public.role_permissions (role, permission, description) VALUES
    ('instructor'::public.user_role, 'enrollments.view', 'View paid course enrollments for assigned courses'),
    ('admin'::public.user_role, 'enrollments.view', 'View paid course enrollments for assigned courses'),
    ('admin'::public.user_role, 'enrollments.approve', 'Approve or reject paid course enrollments for assigned courses')
ON CONFLICT (role, permission) DO NOTHING;

-- 5. Seed official organization UPI / Bank details into admin_settings (admin-editable)
--    Populated only when missing or blank so subsequent admin edits are preserved.
INSERT INTO public.admin_settings (key, value, description)
VALUES
    ('payment_upi_id', to_jsonb('9791126662.1@hdfc'::text), 'Official organization receiver UPI ID'),
    ('payment_account_name', to_jsonb('TAMILNADU VOLUNTEERS'::text), 'Official bank account holder name'),
    ('payment_bank_name', to_jsonb('HDFC BANK (CIT NAGAR, CHENNAI)'::text), 'Official receiver bank and branch'),
    ('payment_account_number', to_jsonb('50200078305862 (Current Account (CA))'::text), 'Official bank account number'),
    ('payment_ifsc', to_jsonb('HDFC0002043'::text), 'Official bank IFSC code')
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    updated_at = timezone('utc'::text, now())
WHERE COALESCE(NULLIF(TRIM(BOTH '"' FROM public.admin_settings.value::text), ''), '') = '';

-- 6. Private Storage Bucket: payment-proofs (jpg/png/webp, max 5 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'payment-proofs',
    'payment-proofs',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS for payment-proofs:
-- Students upload & read only inside their own <uid>/<courseId>/... folder.
-- Super/Master admins read all; Admins/Instructors read only for their assigned courses.
DROP POLICY IF EXISTS "Students upload own payment proofs" ON storage.objects;
CREATE POLICY "Students upload own payment proofs"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'payment-proofs'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "Payment proofs viewable by owner or scoped staff" ON storage.objects;
CREATE POLICY "Payment proofs viewable by owner or scoped staff"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'payment-proofs'
        AND (
            (storage.foldername(name))[1] = auth.uid()::text
            OR public.is_super_admin()
            OR (
                public.has_permission('enrollments.view')
                AND EXISTS (
                    SELECT 1 FROM public.payments p
                    WHERE p.proof_path = name
                      AND (
                          public.is_assigned_admin(p.course_id)
                          OR public.is_assigned_instructor(p.course_id)
                      )
                )
            )
        )
    );

-- 7. Update has_approved_course_access so active/approved/completed/enrolled course enrollments grant access
CREATE OR REPLACE FUNCTION public.has_approved_course_access(p_course_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_workshop_id UUID;
BEGIN
    IF public.is_super_admin() OR public.is_assigned_admin(p_course_id) OR public.is_assigned_instructor(p_course_id) THEN
        RETURN TRUE;
    END IF;

    IF auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.course_enrollments
        WHERE course_id = p_course_id
          AND student_id = auth.uid()
          AND status IN ('active', 'approved', 'completed', 'enrolled')
    ) THEN
        RETURN TRUE;
    END IF;

    SELECT workshop_id INTO v_workshop_id
    FROM public.courses
    WHERE id = p_course_id;

    IF v_workshop_id IS NOT NULL THEN
        RETURN public.has_approved_workshop_access(v_workshop_id);
    END IF;

    RETURN FALSE;
END;
$$;

-- 8. Harden course_enrollments & payments RLS
DROP POLICY IF EXISTS "Students and admins insert course enrollments" ON public.course_enrollments;
CREATE POLICY "Students and admins insert course enrollments"
    ON public.course_enrollments FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_super_admin()
        OR public.is_assigned_admin(course_id)
        OR (
            student_id = auth.uid()
            AND (
                EXISTS (
                    SELECT 1 FROM public.courses c
                    WHERE c.id = course_enrollments.course_id
                      AND COALESCE(c.is_paid, FALSE) = FALSE
                )
                OR status IN ('payment_pending', 'payment_verification_pending')
            )
        )
    );

DROP POLICY IF EXISTS "Payments select policy" ON public.payments;
DROP POLICY IF EXISTS "Students can view own payments; Admins can view all" ON public.payments;
CREATE POLICY "Payments select policy"
    ON public.payments FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_super_admin()
        OR (
            public.has_permission('enrollments.view')
            AND course_id IS NOT NULL
            AND (
                public.is_assigned_admin(course_id)
                OR public.is_assigned_instructor(course_id)
            )
        )
    );

DROP POLICY IF EXISTS "Students submit payments" ON public.payments;
CREATE POLICY "Students submit payments"
    ON public.payments FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_super_admin()
        OR (
            student_id = auth.uid()
            AND status::text = 'pending'
            AND approved_by IS NULL
            AND approved_at IS NULL
            AND verified_by IS NULL
            AND verified_at IS NULL
        )
    );

DROP POLICY IF EXISTS "Admins manage payments" ON public.payments;
DROP POLICY IF EXISTS "Only admins can verify or update payments" ON public.payments;
CREATE POLICY "Admins manage payments"
    ON public.payments FOR UPDATE
    TO authenticated
    USING (
        public.has_permission('enrollments.approve')
        AND (
            public.is_super_admin()
            OR (course_id IS NOT NULL AND public.is_assigned_admin(course_id))
        )
    )
    WITH CHECK (
        public.has_permission('enrollments.approve')
        AND (
            public.is_super_admin()
            OR (course_id IS NOT NULL AND public.is_assigned_admin(course_id))
        )
    );

-- 9. Student RPC: Submit Paid Course Payment (server reads course price, prevents duplicate UTR/pending, sends role-scoped notifications)
CREATE OR REPLACE FUNCTION public.submit_paid_course_payment(
    p_course_id UUID,
    p_utr TEXT DEFAULT NULL,
    p_proof_path TEXT DEFAULT NULL,
    p_proof_signed_url TEXT DEFAULT NULL
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_course RECORD;
    v_student RECORD;
    v_existing_enr RECORD;
    v_enr_id UUID;
    v_clean_utr TEXT := NULLIF(UPPER(REGEXP_REPLACE(COALESCE(p_utr, ''), '\s+', '', 'g')), '');
    v_clean_proof TEXT := NULLIF(TRIM(COALESCE(p_proof_path, '')), '');
    v_payment public.payments;
    v_amount_label TEXT;
    v_msg TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT id, title, price, is_paid, is_published, created_by
    INTO v_course
    FROM public.courses
    WHERE id = p_course_id;

    IF v_course.id IS NULL THEN
        RAISE EXCEPTION 'Course not found';
    END IF;

    IF NOT COALESCE(v_course.is_paid, FALSE) OR COALESCE(v_course.price, 0) <= 0 THEN
        RAISE EXCEPTION 'This course is free and does not require payment';
    END IF;

    IF v_clean_proof IS NULL AND v_clean_utr IS NULL THEN
        RAISE EXCEPTION 'Please upload a payment screenshot or enter the 12-digit UTR number';
    END IF;

    IF v_clean_utr IS NOT NULL AND v_clean_utr !~ '^\d{12}$' THEN
        RAISE EXCEPTION 'UTR must be a valid 12-digit numeric reference number';
    END IF;

    IF v_clean_proof IS NOT NULL AND v_clean_proof NOT LIKE (v_uid::text || '/%') THEN
        RAISE EXCEPTION 'Invalid payment proof storage path';
    END IF;

    -- Check existing enrollment
    SELECT id, status INTO v_existing_enr
    FROM public.course_enrollments
    WHERE course_id = p_course_id AND student_id = v_uid;

    IF v_existing_enr.id IS NOT NULL AND v_existing_enr.status IN ('active', 'approved', 'completed', 'enrolled') THEN
        RAISE EXCEPTION 'You are already approved for this course';
    END IF;

    -- Block duplicate pending payment for same student/course
    IF EXISTS (
        SELECT 1 FROM public.payments
        WHERE course_id = p_course_id
          AND student_id = v_uid
          AND status::text = 'pending'
    ) THEN
        RAISE EXCEPTION 'A payment for this course is already pending verification';
    END IF;

    -- Block duplicate UTR across non-rejected payments
    IF v_clean_utr IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.payments
        WHERE UPPER(TRIM(utr)) = v_clean_utr
          AND status::text <> 'rejected'
    ) THEN
        RAISE EXCEPTION 'This UTR number has already been used for another payment';
    END IF;

    -- Create or move course_enrollments row to payment_verification_pending
    IF v_existing_enr.id IS NULL THEN
        INSERT INTO public.course_enrollments (
            course_id, student_id, status, progress_percentage, is_completed, enrolled_at
        )
        VALUES (
            p_course_id, v_uid, 'payment_verification_pending', 0.0, FALSE, timezone('utc'::text, now())
        )
        RETURNING id INTO v_enr_id;
    ELSE
        UPDATE public.course_enrollments
        SET status = 'payment_verification_pending',
            updated_at = timezone('utc'::text, now())
        WHERE id = v_existing_enr.id
        RETURNING id INTO v_enr_id;
    END IF;

    -- Insert payments row using authoritative server price
    INSERT INTO public.payments (
        course_id,
        course_enrollment_id,
        student_id,
        amount,
        currency,
        payment_method,
        transaction_reference,
        utr,
        proof_path,
        payment_proof_url,
        status
    )
    VALUES (
        p_course_id,
        v_enr_id,
        v_uid,
        v_course.price,
        'INR',
        'UPI',
        v_clean_utr,
        v_clean_utr,
        v_clean_proof,
        v_clean_proof,
        'pending'::public.payment_status
    )
    RETURNING * INTO v_payment;

    SELECT full_name INTO v_student FROM public.profiles WHERE id = v_uid;

    v_amount_label := TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM TO_CHAR(v_course.price, 'FM999999990.00')));
    IF v_amount_label = '' THEN v_amount_label := '0'; END IF;

    -- Student confirmation notification
    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
        v_uid,
        'Payment submitted, verification in progress',
        'Payment submitted, verification in progress for "' || v_course.title || '" (₹' || v_amount_label || ').',
        'info'::public.notification_type,
        '/student/courses/' || p_course_id::text || '/enroll'
    );

    v_msg := COALESCE(v_student.full_name, 'A student') || ' paid ₹' || v_amount_label || ' for ' || v_course.title;
    IF p_proof_signed_url IS NOT NULL AND TRIM(p_proof_signed_url) <> '' THEN
        v_msg := v_msg || ' • Screenshot: ' || TRIM(p_proof_signed_url);
    END IF;

    -- Notify Master Admin & Super Admin (all courses) and assigned Admins
    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    SELECT DISTINCT recipient_id,
        'Paid Course Payment Pending Approval',
        v_msg,
        'info'::public.notification_type,
        '/admin/paid-enrollments?payment=' || v_payment.id::text
    FROM (
        SELECT p.id AS recipient_id
        FROM public.profiles p
        WHERE p.role IN ('master_admin'::public.user_role, 'super_admin'::public.user_role)
        UNION
        SELECT ca.admin_id AS recipient_id
        FROM public.course_admins ca
        WHERE ca.course_id = p_course_id
    ) admin_recipients;

    -- Notify assigned Instructors (view-only link in Instructor Console)
    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    SELECT DISTINCT ci.instructor_id,
        'Paid Course Payment Submitted',
        v_msg,
        'info'::public.notification_type,
        '/instructor/paid-enrollments?payment=' || v_payment.id::text
    FROM public.course_instructors ci
    WHERE ci.course_id = p_course_id;

    RETURN v_payment;
END;
$$;

-- 10. Staff RPC: Approve Paid Course Payment
CREATE OR REPLACE FUNCTION public.approve_paid_course_payment(p_payment_id UUID)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_payment public.payments;
    v_course_title TEXT;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.has_permission('enrollments.approve') THEN
        RAISE EXCEPTION 'Forbidden: You do not have enrollments.approve permission';
    END IF;

    SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id;
    IF v_payment.id IS NULL THEN
        RAISE EXCEPTION 'Payment record not found';
    END IF;

    IF NOT (public.is_super_admin() OR (v_payment.course_id IS NOT NULL AND public.is_assigned_admin(v_payment.course_id))) THEN
        RAISE EXCEPTION 'Forbidden: You are not assigned to this course';
    END IF;

    UPDATE public.payments
    SET status = 'approved'::public.payment_status,
        approved_by = v_uid,
        approved_at = v_now,
        verified_by = v_uid,
        verified_at = v_now,
        rejection_reason = NULL,
        updated_at = v_now
    WHERE id = p_payment_id
    RETURNING * INTO v_payment;

    IF v_payment.course_id IS NOT NULL THEN
        INSERT INTO public.course_enrollments (
            course_id, student_id, status, progress_percentage, is_completed, enrolled_at, updated_at
        )
        VALUES (
            v_payment.course_id, v_payment.student_id, 'active', 0.0, FALSE, v_now, v_now
        )
        ON CONFLICT (student_id, course_id) DO UPDATE
        SET status = 'active',
            updated_at = v_now;

        SELECT title INTO v_course_title FROM public.courses WHERE id = v_payment.course_id;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_payment.student_id,
            'Enrollment Approved — Start Learning!',
            'Your payment for "' || COALESCE(v_course_title, 'Paid Course') || '" has been verified and approved. Full course access is now unlocked.',
            'success'::public.notification_type,
            '/student/courses/' || v_payment.course_id::text
        );
    END IF;

    RETURN v_payment;
END;
$$;

-- 11. Staff RPC: Reject Paid Course Payment
CREATE OR REPLACE FUNCTION public.reject_paid_course_payment(
    p_payment_id UUID,
    p_reason TEXT
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_payment public.payments;
    v_course_title TEXT;
    v_clean_reason TEXT := TRIM(COALESCE(p_reason, ''));
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.has_permission('enrollments.approve') THEN
        RAISE EXCEPTION 'Forbidden: You do not have enrollments.approve permission';
    END IF;

    IF v_clean_reason = '' THEN
        RAISE EXCEPTION 'A rejection reason is required';
    END IF;

    SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id;
    IF v_payment.id IS NULL THEN
        RAISE EXCEPTION 'Payment record not found';
    END IF;

    IF NOT (public.is_super_admin() OR (v_payment.course_id IS NOT NULL AND public.is_assigned_admin(v_payment.course_id))) THEN
        RAISE EXCEPTION 'Forbidden: You are not assigned to this course';
    END IF;

    UPDATE public.payments
    SET status = 'rejected'::public.payment_status,
        rejection_reason = v_clean_reason,
        admin_notes = v_clean_reason,
        verified_by = v_uid,
        verified_at = v_now,
        updated_at = v_now
    WHERE id = p_payment_id
    RETURNING * INTO v_payment;

    IF v_payment.course_id IS NOT NULL THEN
        UPDATE public.course_enrollments
        SET status = 'rejected',
            updated_at = v_now
        WHERE course_id = v_payment.course_id
          AND student_id = v_payment.student_id;

        SELECT title INTO v_course_title FROM public.courses WHERE id = v_payment.course_id;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_payment.student_id,
            'Payment Verification Rejected',
            'Your payment for "' || COALESCE(v_course_title, 'Paid Course') || '" was rejected: ' || v_clean_reason || '. Please resubmit valid payment proof.',
            'warning'::public.notification_type,
            '/student/courses/' || v_payment.course_id::text || '/pay'
        );
    END IF;

    RETURN v_payment;
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_paid_course_payment(UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_paid_course_payment(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_paid_course_payment(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_approved_course_access(UUID) TO authenticated;
