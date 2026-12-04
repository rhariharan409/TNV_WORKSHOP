-- ==============================================================================
-- Migration: 20240101000020_harden_payment_flow.sql
-- Purpose  : Hardened paid-course payment flow:
--            - Server-generated payment intents (create_payment_intent)
--            - Proof submission RPC (submit_payment_proof)
--            - Bank-amount-verified, locked, idempotent approval (approve_payment)
--            - Immutable audit log table (payment_audit)
--            - DB trigger requiring approved payment for paid course enrollments
--            - Strict RPC-only mutation RLS on payments & {uid}/{payment_id} storage
-- Safe to re-run: Uses IF NOT EXISTS, DROP POLICY IF EXISTS, CREATE OR REPLACE.
-- ==============================================================================

-- Note: public.payment_status enum values are added in 20240101000017b_payment_enum_values.sql

-- 1. Extend public.payments with snapshot pricing (paise), reference code, expiry, UPI link
ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS expected_amount BIGINT,
    ADD COLUMN IF NOT EXISTS received_amount BIGINT,
    ADD COLUMN IF NOT EXISTS reference_code TEXT,
    ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS upi_link TEXT;

-- Backfill expected_amount (paise) on any legacy rows
UPDATE public.payments
SET expected_amount = ROUND(amount * 100)::BIGINT
WHERE expected_amount IS NULL AND amount IS NOT NULL;

-- Replace UTR uniqueness index to block a UTR already used on ANY other payment
DROP INDEX IF EXISTS public.unique_payments_nonrejected_utr;
DROP INDEX IF EXISTS public.unique_payments_utr_global;
CREATE UNIQUE INDEX IF NOT EXISTS unique_payments_utr_global
    ON public.payments (UPPER(TRIM(utr)))
    WHERE utr IS NOT NULL AND TRIM(utr) <> '';

DROP INDEX IF EXISTS public.unique_payments_reference_code;
CREATE UNIQUE INDEX IF NOT EXISTS unique_payments_reference_code
    ON public.payments (UPPER(TRIM(reference_code)))
    WHERE reference_code IS NOT NULL AND TRIM(reference_code) <> '';

-- Keep status-only predicates using immutable enum comparisons (no ::text or now())
DROP INDEX IF EXISTS public.unique_payments_pending_course_student;
CREATE UNIQUE INDEX IF NOT EXISTS unique_payments_pending_course_student
    ON public.payments (course_id, student_id)
    WHERE course_id IS NOT NULL AND status IN ('pending'::public.payment_status, 'pending_review'::public.payment_status);

DROP INDEX IF EXISTS public.unique_payments_open_intent_course_student;
CREATE UNIQUE INDEX IF NOT EXISTS unique_payments_open_intent_course_student
    ON public.payments (course_id, student_id)
    WHERE course_id IS NOT NULL AND status = 'awaiting_proof'::public.payment_status;

DROP INDEX IF EXISTS public.idx_payments_student_status;
CREATE INDEX IF NOT EXISTS idx_payments_student_status
    ON public.payments (student_id, status);

-- 3. Immutable Audit Table: public.payment_audit
CREATE TABLE IF NOT EXISTS public.payment_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
    actor UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    old_status TEXT,
    new_status TEXT NOT NULL,
    amount BIGINT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP INDEX IF EXISTS public.idx_payment_audit_payment;
CREATE INDEX IF NOT EXISTS idx_payment_audit_payment
    ON public.payment_audit (payment_id, created_at DESC);

ALTER TABLE public.payment_audit ENABLE ROW LEVEL SECURITY;

-- Enforce append-only immutability on payment_audit
CREATE OR REPLACE FUNCTION public._prevent_payment_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'payment_audit is append-only and immutable';
END;
$$;

DROP TRIGGER IF EXISTS trg_payment_audit_immutable ON public.payment_audit;
CREATE TRIGGER trg_payment_audit_immutable
    BEFORE UPDATE OR DELETE ON public.payment_audit
    FOR EACH ROW
    EXECUTE FUNCTION public._prevent_payment_audit_mutation();

-- Audit RLS: scoped staff SELECT only, zero direct client INSERT/UPDATE/DELETE
DROP POLICY IF EXISTS "Payment audit viewable by scoped staff" ON public.payment_audit;
CREATE POLICY "Payment audit viewable by scoped staff"
    ON public.payment_audit FOR SELECT
    TO authenticated
    USING (
        public.is_super_admin()
        OR (
            public.has_permission('enrollments.view')
            AND EXISTS (
                SELECT 1 FROM public.payments p
                WHERE p.id = payment_audit.payment_id
                  AND p.course_id IS NOT NULL
                  AND (
                      public.is_assigned_admin(p.course_id)
                      OR public.is_assigned_instructor(p.course_id)
                  )
            )
        )
    );

-- Automatic state-change audit trigger on public.payments
CREATE OR REPLACE FUNCTION public._log_payment_audit_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_action TEXT;
    v_actor UUID;
    v_amount BIGINT;
    v_notes TEXT;
BEGIN
    IF TG_OP = 'INSERT' OR (OLD.status IS DISTINCT FROM NEW.status) THEN
        v_action := NULLIF(current_setting('app.payment_audit_action', true), '');
        IF v_action IS NULL THEN
            v_action := CASE
                WHEN TG_OP = 'INSERT' THEN 'create_intent'
                ELSE 'status_' || NEW.status::text
            END;
        END IF;

        v_actor := COALESCE(auth.uid(), NEW.approved_by, NEW.verified_by, NEW.student_id);
        v_amount := COALESCE(NEW.received_amount, NEW.expected_amount, ROUND(NEW.amount * 100)::BIGINT);
        v_notes := NULLIF(LEFT(TRIM(COALESCE(
            NULLIF(current_setting('app.payment_audit_notes', true), ''),
            NEW.rejection_reason,
            NEW.admin_notes,
            ''
        )), 500), '');

        INSERT INTO public.payment_audit (
            payment_id, actor, action, old_status, new_status, amount, notes
        )
        VALUES (
            NEW.id,
            v_actor,
            v_action,
            CASE WHEN TG_OP = 'UPDATE' THEN OLD.status::text ELSE NULL END,
            NEW.status::text,
            v_amount,
            v_notes
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_write_audit ON public.payments;
CREATE TRIGGER trg_payments_write_audit
    AFTER INSERT OR UPDATE ON public.payments
    FOR EACH ROW
    EXECUTE FUNCTION public._log_payment_audit_change();

-- 4. DB Guard Trigger: Approved enrollment on a paid course requires an approved payment
CREATE OR REPLACE FUNCTION public._enforce_paid_course_payment_on_enroll()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_course RECORD;
BEGIN
    IF NEW.status IN ('active', 'approved', 'completed', 'enrolled') THEN
        SELECT is_paid, price INTO v_course
        FROM public.courses
        WHERE id = NEW.course_id;

        IF COALESCE(v_course.is_paid, FALSE) = TRUE AND COALESCE(v_course.price, 0) > 0 THEN
            IF NOT EXISTS (
                SELECT 1 FROM public.payments p
                WHERE p.course_id = NEW.course_id
                  AND p.student_id = NEW.student_id
                  AND p.status::text IN ('approved', 'verified')
            ) THEN
                RAISE EXCEPTION 'Approved enrollment on a paid course requires an approved payment';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_require_approved_payment_for_paid_course ON public.course_enrollments;
CREATE TRIGGER trg_require_approved_payment_for_paid_course
    BEFORE INSERT OR UPDATE ON public.course_enrollments
    FOR EACH ROW
    EXECUTE FUNCTION public._enforce_paid_course_payment_on_enroll();

-- 5. Server RFC-3986 URL encoder + UPI link builder helpers
CREATE OR REPLACE FUNCTION public._upi_url_encode(p_input TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    v_bytes BYTEA;
    v_len INT;
    v_i INT;
    v_byte INT;
    v_char TEXT;
    v_out TEXT := '';
BEGIN
    IF p_input IS NULL THEN
        RETURN '';
    END IF;

    v_bytes := convert_to(p_input, 'UTF8');
    v_len := octet_length(v_bytes);
    IF v_len = 0 THEN
        RETURN '';
    END IF;

    FOR v_i IN 0..(v_len - 1) LOOP
        v_byte := get_byte(v_bytes, v_i);
        -- Unreserved: A-Z (65-90), a-z (97-122), 0-9 (48-57), - (45), . (46), _ (95), ~ (126)
        IF (v_byte BETWEEN 65 AND 90)
           OR (v_byte BETWEEN 97 AND 122)
           OR (v_byte BETWEEN 48 AND 57)
           OR v_byte IN (45, 46, 95, 126) THEN
            v_char := chr(v_byte);
            v_out := v_out || v_char;
        ELSE
            v_out := v_out || '%' || UPPER(LPAD(to_hex(v_byte), 2, '0'));
        END IF;
    END LOOP;

    RETURN v_out;
END;
$$;

CREATE OR REPLACE FUNCTION public._build_upi_link(
    p_vpa TEXT,
    p_org_name TEXT,
    p_expected_paise BIGINT,
    p_reference_code TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    v_vpa TEXT := TRIM(COALESCE(p_vpa, ''));
    v_org TEXT;
    v_note TEXT;
    v_am TEXT;
BEGIN
    IF v_vpa = '' OR LOWER(v_vpa) = 'tnvworkshop@okhdfcbank' THEN
        RAISE EXCEPTION 'Official UPI VPA is not configured';
    END IF;

    IF p_expected_paise IS NULL OR p_expected_paise <= 0 THEN
        RAISE EXCEPTION 'Invalid payment amount';
    END IF;

    -- Org name: letters and spaces only
    v_org := TRIM(regexp_replace(regexp_replace(COALESCE(p_org_name, 'TAMILNADU VOLUNTEERS'), '[^a-zA-Z ]', ' ', 'g'), '\s+', ' ', 'g'));
    IF v_org = '' THEN
        v_org := 'TAMILNADU VOLUNTEERS';
    END IF;

    -- Note: max 30 chars, alphanumeric + hyphen + space only
    v_note := LEFT(TRIM(regexp_replace(regexp_replace(COALESCE(p_reference_code, ''), '[^a-zA-Z0-9 -]', '', 'g'), '\s+', ' ', 'g')), 30);
    IF v_note = '' THEN
        RAISE EXCEPTION 'Payment reference code is required';
    END IF;

    v_am := TRIM(TO_CHAR((p_expected_paise / 100.0), 'FM999999990.00'));

    RETURN 'upi://pay?pa=' || v_vpa
        || '&pn=' || public._upi_url_encode(v_org)
        || '&am=' || v_am
        || '&cu=INR'
        || '&tn=' || public._upi_url_encode(v_note);
END;
$$;

-- 6. Server RPC: create_payment_intent(course_id)
CREATE OR REPLACE FUNCTION public.create_payment_intent(p_course_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_course RECORD;
    v_existing_enr RECORD;
    v_open_intent public.payments;
    v_open_count INT;
    v_expected_paise BIGINT;
    v_amount_rupees NUMERIC(10, 2);
    v_vpa TEXT;
    v_org_name TEXT;
    v_alphabet CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    v_ref TEXT;
    v_attempt INT := 0;
    v_upi_link TEXT;
    v_expires TIMESTAMPTZ := timezone('utc'::text, now()) + INTERVAL '30 minutes';
    v_new_payment public.payments;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT id, title, is_paid, price, is_published
    INTO v_course
    FROM public.courses
    WHERE id = p_course_id;

    IF v_course.id IS NULL THEN
        RAISE EXCEPTION 'Course not found';
    END IF;

    IF NOT COALESCE(v_course.is_paid, FALSE) OR COALESCE(v_course.price, 0) <= 0 THEN
        RAISE EXCEPTION 'Cannot create payment intent for a free course';
    END IF;

    -- Reject already-approved enrollments
    SELECT id, status INTO v_existing_enr
    FROM public.course_enrollments
    WHERE course_id = p_course_id AND student_id = v_uid;

    IF v_existing_enr.id IS NOT NULL AND v_existing_enr.status IN ('active', 'approved', 'completed', 'enrolled') THEN
        RAISE EXCEPTION 'You are already approved for this course';
    END IF;

    -- Reject if a submitted proof is already under review
    IF EXISTS (
        SELECT 1 FROM public.payments
        WHERE course_id = p_course_id
          AND student_id = v_uid
          AND status::text IN ('pending_review', 'pending')
    ) THEN
        RAISE EXCEPTION 'Your payment proof for this course is already under review';
    END IF;

    -- Mark any expired open intents for this student as 'expired' before checking open intents
    -- so unique_payments_open_intent_course_student cannot block creating a fresh intent.
    PERFORM set_config('app.payment_audit_action', 'expire', true);
    PERFORM set_config('app.payment_audit_notes', 'Payment intent expired before new checkout', true);
    UPDATE public.payments
    SET status = 'expired'::public.payment_status,
        updated_at = timezone('utc'::text, now())
    WHERE student_id = v_uid
      AND status = 'awaiting_proof'::public.payment_status
      AND expires_at IS NOT NULL
      AND expires_at <= timezone('utc'::text, now());

    -- Return existing open (non-expired) intent for this student + course (preserving price snapshot)
    SELECT * INTO v_open_intent
    FROM public.payments
    WHERE course_id = p_course_id
      AND student_id = v_uid
      AND status = 'awaiting_proof'::public.payment_status
      AND (expires_at IS NULL OR expires_at > timezone('utc'::text, now()))
    ORDER BY created_at DESC
    LIMIT 1;

    IF v_open_intent.id IS NOT NULL THEN
        RETURN jsonb_build_object(
            'payment_id', v_open_intent.id,
            'upi_link', v_open_intent.upi_link,
            'reference_code', v_open_intent.reference_code,
            'amount', v_open_intent.amount,
            'expected_amount', v_open_intent.expected_amount,
            'expires_at', v_open_intent.expires_at,
            'status', v_open_intent.status::text
        );
    END IF;

    -- Enforce max 3 open intents per student across all courses
    SELECT COUNT(*) INTO v_open_count
    FROM public.payments
    WHERE student_id = v_uid
      AND status::text = 'awaiting_proof'
      AND (expires_at IS NULL OR expires_at > timezone('utc'::text, now()));

    IF v_open_count >= 3 THEN
        RAISE EXCEPTION 'You have 3 open payment intents. Complete an existing payment or wait for one to expire before creating another.';
    END IF;

    -- Fetch VPA & Org Name from admin_settings
    SELECT NULLIF(TRIM(BOTH '"' FROM value::text), '') INTO v_vpa
    FROM public.admin_settings
    WHERE key = 'payment_upi_id';

    SELECT NULLIF(TRIM(BOTH '"' FROM value::text), '') INTO v_org_name
    FROM public.admin_settings
    WHERE key = 'payment_account_name';

    -- Snapshot authoritative server price in paise
    v_amount_rupees := ROUND(v_course.price::numeric, 2);
    v_expected_paise := ROUND(v_amount_rupees * 100)::BIGINT;

    -- Generate unique reference_code: TNV-7 random chars
    LOOP
        v_attempt := v_attempt + 1;
        v_ref := 'TNV-' ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1) ||
            substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);

        EXIT WHEN NOT EXISTS (
            SELECT 1 FROM public.payments WHERE UPPER(TRIM(reference_code)) = v_ref
        ) OR v_attempt >= 15;
    END LOOP;

    v_upi_link := public._build_upi_link(v_vpa, v_org_name, v_expected_paise, v_ref);

    PERFORM set_config('app.payment_audit_action', 'create_intent', true);
    PERFORM set_config('app.payment_audit_notes', 'Server payment intent created (' || v_ref || ')', true);

    INSERT INTO public.payments (
        course_id,
        course_enrollment_id,
        student_id,
        amount,
        expected_amount,
        currency,
        payment_method,
        reference_code,
        upi_link,
        expires_at,
        status
    )
    VALUES (
        p_course_id,
        v_existing_enr.id,
        v_uid,
        v_amount_rupees,
        v_expected_paise,
        'INR',
        'UPI',
        v_ref,
        v_upi_link,
        v_expires,
        'awaiting_proof'::public.payment_status
    )
    RETURNING * INTO v_new_payment;

    RETURN jsonb_build_object(
        'payment_id', v_new_payment.id,
        'upi_link', v_new_payment.upi_link,
        'reference_code', v_new_payment.reference_code,
        'amount', v_new_payment.amount,
        'expected_amount', v_new_payment.expected_amount,
        'expires_at', v_new_payment.expires_at,
        'status', v_new_payment.status::text
    );
END;
$$;

-- 7. Server RPC: submit_payment_proof(payment_id, proof_path, utr)
CREATE OR REPLACE FUNCTION public.submit_payment_proof(
    p_payment_id UUID,
    p_proof_path TEXT DEFAULT NULL,
    p_utr TEXT DEFAULT NULL
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_payment public.payments;
    v_course RECORD;
    v_student RECORD;
    v_existing_enr RECORD;
    v_enr_id UUID;
    v_clean_utr TEXT := NULLIF(UPPER(REGEXP_REPLACE(COALESCE(p_utr, ''), '\s+', '', 'g')), '');
    v_clean_proof TEXT := NULLIF(LEFT(TRIM(COALESCE(p_proof_path, '')), 300), '');
    v_amount_label TEXT;
    v_msg TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT * INTO v_payment
    FROM public.payments
    WHERE id = p_payment_id
    FOR UPDATE;

    IF v_payment.id IS NULL THEN
        RAISE EXCEPTION 'Payment intent not found';
    END IF;

    IF v_payment.student_id <> v_uid THEN
        RAISE EXCEPTION 'Forbidden: You cannot submit proof for another student''s payment';
    END IF;

    IF v_payment.status::text <> 'awaiting_proof' THEN
        RAISE EXCEPTION 'Proof can only be submitted for a payment in awaiting_proof state (current: %)', v_payment.status::text;
    END IF;

    IF v_payment.expires_at IS NOT NULL AND v_payment.expires_at <= timezone('utc'::text, now()) THEN
        RAISE EXCEPTION 'Payment intent has expired. Please generate a new QR and reference code.';
    END IF;

    IF v_clean_proof IS NULL AND v_clean_utr IS NULL THEN
        RAISE EXCEPTION 'Please upload a payment screenshot or enter your 12-digit UTR number';
    END IF;

    IF v_clean_utr IS NOT NULL AND v_clean_utr !~ '^\d{12}$' THEN
        RAISE EXCEPTION 'UTR must be a valid 12-digit numeric reference number';
    END IF;

    IF v_clean_proof IS NOT NULL AND v_clean_proof NOT LIKE (v_uid::text || '/' || p_payment_id::text || '/%') THEN
        RAISE EXCEPTION 'Invalid payment proof storage path (must be under your payment folder)';
    END IF;

    -- Block duplicate UTR across ANY other payment
    IF v_clean_utr IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.payments
        WHERE UPPER(TRIM(utr)) = v_clean_utr
          AND id <> p_payment_id
    ) THEN
        RAISE EXCEPTION 'This UTR number has already been used on another payment';
    END IF;

    -- Block duplicate pending_review for same course + student
    IF v_payment.course_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.payments
        WHERE course_id = v_payment.course_id
          AND student_id = v_uid
          AND id <> p_payment_id
          AND status::text IN ('pending_review', 'pending')
    ) THEN
        RAISE EXCEPTION 'Another payment for this course is already under review';
    END IF;

    -- Ensure enrollment row exists in payment_verification_pending state
    IF v_payment.course_id IS NOT NULL THEN
        SELECT id, status INTO v_existing_enr
        FROM public.course_enrollments
        WHERE course_id = v_payment.course_id AND student_id = v_uid;

        IF v_existing_enr.id IS NULL THEN
            INSERT INTO public.course_enrollments (
                course_id, student_id, status, progress_percentage, is_completed, enrolled_at
            )
            VALUES (
                v_payment.course_id, v_uid, 'payment_verification_pending', 0.0, FALSE, timezone('utc'::text, now())
            )
            RETURNING id INTO v_enr_id;
        ELSE
            IF v_existing_enr.status IN ('active', 'approved', 'completed', 'enrolled') THEN
                RAISE EXCEPTION 'Course is already unlocked for your account';
            END IF;
            UPDATE public.course_enrollments
            SET status = 'payment_verification_pending',
                updated_at = timezone('utc'::text, now())
            WHERE id = v_existing_enr.id
            RETURNING id INTO v_enr_id;
        END IF;
    END IF;

    PERFORM set_config('app.payment_audit_action', 'submit_proof', true);
    PERFORM set_config('app.payment_audit_notes', COALESCE('UTR: ' || v_clean_utr, 'Screenshot submitted'), true);

    UPDATE public.payments
    SET status = 'pending_review'::public.payment_status,
        utr = v_clean_utr,
        transaction_reference = COALESCE(v_clean_utr, v_payment.reference_code),
        proof_path = v_clean_proof,
        payment_proof_url = v_clean_proof,
        course_enrollment_id = COALESCE(v_enr_id, v_payment.course_enrollment_id),
        updated_at = timezone('utc'::text, now())
    WHERE id = p_payment_id
      AND student_id = v_uid
      AND status::text = 'awaiting_proof'
    RETURNING * INTO v_payment;

    IF v_payment.id IS NULL THEN
        RAISE EXCEPTION 'Could not transition payment to pending_review';
    END IF;

    SELECT id, title INTO v_course FROM public.courses WHERE id = v_payment.course_id;
    SELECT full_name INTO v_student FROM public.profiles WHERE id = v_uid;

    v_amount_label := TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM TO_CHAR(v_payment.amount, 'FM999999990.00')));
    IF v_amount_label = '' THEN v_amount_label := '0'; END IF;

    -- Notify student
    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
        v_uid,
        'Payment submitted, verification in progress',
        'Payment submitted (Ref: ' || COALESCE(v_payment.reference_code, 'N/A') || ') for "' || COALESCE(v_course.title, 'Course') || '" (₹' || v_amount_label || '). Under review.',
        'info'::public.notification_type,
        '/student/courses/' || COALESCE(v_payment.course_id::text, '') || '/enroll'
    );

    -- Notify staff (without logging sensitive/PII UPI URI)
    v_msg := COALESCE(v_student.full_name, 'A student') || ' paid ₹' || v_amount_label || ' for ' || COALESCE(v_course.title, 'Paid Course') || ' (Ref: ' || COALESCE(v_payment.reference_code, 'N/A') || ')';

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    SELECT DISTINCT recipient_id,
        'Paid Course Payment Pending Review',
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
        WHERE ca.course_id = v_payment.course_id
    ) admin_recipients;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    SELECT DISTINCT ci.instructor_id,
        'Paid Course Payment Submitted',
        v_msg,
        'info'::public.notification_type,
        '/instructor/paid-enrollments?payment=' || v_payment.id::text
    FROM public.course_instructors ci
    WHERE ci.course_id = v_payment.course_id;

    RETURN v_payment;
END;
$$;

-- 8. Server RPC: approve_payment(payment_id, received_amount, notes)
--    Row-locked, bank-amount-matched, idempotent, role/course scoped.
CREATE OR REPLACE FUNCTION public.approve_payment(
    p_payment_id UUID,
    p_received_amount NUMERIC,
    p_notes TEXT DEFAULT NULL
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_payment public.payments;
    v_expected_paise BIGINT;
    v_received_paise BIGINT;
    v_clean_notes TEXT := NULLIF(LEFT(TRIM(COALESCE(p_notes, '')), 500), '');
    v_course_title TEXT;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.has_permission('enrollments.approve') THEN
        RAISE EXCEPTION 'Forbidden: You do not have enrollments.approve permission';
    END IF;

    -- Lock row to prevent concurrent double-processing
    SELECT * INTO v_payment
    FROM public.payments
    WHERE id = p_payment_id
    FOR UPDATE;

    IF v_payment.id IS NULL THEN
        RAISE EXCEPTION 'Payment record not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (v_payment.course_id IS NOT NULL AND public.is_assigned_admin(v_payment.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: You are not in scope to approve payments for this course';
    END IF;

    IF p_received_amount IS NULL OR p_received_amount <= 0 THEN
        RAISE EXCEPTION 'Please enter the exact positive amount received in the bank statement';
    END IF;

    v_expected_paise := COALESCE(v_payment.expected_amount, ROUND(v_payment.amount * 100)::BIGINT);
    v_received_paise := ROUND(p_received_amount * 100)::BIGINT;

    -- Idempotent return when already approved with matching amount
    IF v_payment.status::text = 'approved' THEN
        IF v_received_paise <> v_expected_paise THEN
            RAISE EXCEPTION 'Amount mismatch: bank statement amount (₹%) does not match expected amount (₹%).',
                TRIM(TO_CHAR(v_received_paise / 100.0, 'FM999999990.00')),
                TRIM(TO_CHAR(v_expected_paise / 100.0, 'FM999999990.00'));
        END IF;
        RETURN v_payment;
    END IF;

    IF v_payment.status::text NOT IN ('pending_review', 'pending') THEN
        RAISE EXCEPTION 'Payment must be pending_review before approval (current: %)', v_payment.status::text;
    END IF;

    -- Strict bank-statement amount verification before approval
    IF v_received_paise <> v_expected_paise THEN
        RAISE EXCEPTION 'Amount mismatch: bank statement amount (₹%) does not match expected amount (₹%). Do not approve — use Reject / Request correction instead.',
            TRIM(TO_CHAR(v_received_paise / 100.0, 'FM999999990.00')),
            TRIM(TO_CHAR(v_expected_paise / 100.0, 'FM999999990.00'));
    END IF;

    PERFORM set_config('app.payment_audit_action', 'approve', true);
    PERFORM set_config('app.payment_audit_notes', COALESCE(v_clean_notes, 'Approved after bank statement verification'), true);

    UPDATE public.payments
    SET status = 'approved'::public.payment_status,
        received_amount = v_received_paise,
        approved_by = v_uid,
        approved_at = v_now,
        verified_by = v_uid,
        verified_at = v_now,
        admin_notes = COALESCE(v_clean_notes, admin_notes),
        rejection_reason = NULL,
        updated_at = v_now
    WHERE id = p_payment_id
      AND status::text IN ('pending_review', 'pending')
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
            'Your payment (' || COALESCE(v_payment.reference_code, 'verified') || ') for "' || COALESCE(v_course_title, 'Paid Course') || '" has been verified and approved. Course access is now unlocked.',
            'success'::public.notification_type,
            '/student/courses/' || v_payment.course_id::text
        );
    END IF;

    RETURN v_payment;
END;
$$;

-- 9. Update reject_paid_course_payment to enforce row lock, pending_review status, and length limits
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
    v_clean_reason TEXT := LEFT(TRIM(COALESCE(p_reason, '')), 500);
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

    SELECT * INTO v_payment
    FROM public.payments
    WHERE id = p_payment_id
    FOR UPDATE;

    IF v_payment.id IS NULL THEN
        RAISE EXCEPTION 'Payment record not found';
    END IF;

    IF NOT (
        public.is_super_admin()
        OR (v_payment.course_id IS NOT NULL AND public.is_assigned_admin(v_payment.course_id))
    ) THEN
        RAISE EXCEPTION 'Forbidden: You are not assigned to this course';
    END IF;

    IF v_payment.status::text NOT IN ('pending_review', 'pending') THEN
        RAISE EXCEPTION 'Only pending_review payments can be rejected (current: %)', v_payment.status::text;
    END IF;

    PERFORM set_config('app.payment_audit_action', 'reject', true);
    PERFORM set_config('app.payment_audit_notes', v_clean_reason, true);

    UPDATE public.payments
    SET status = 'rejected'::public.payment_status,
        rejection_reason = v_clean_reason,
        admin_notes = v_clean_reason,
        verified_by = v_uid,
        verified_at = v_now,
        updated_at = v_now
    WHERE id = p_payment_id
      AND status::text IN ('pending_review', 'pending')
    RETURNING * INTO v_payment;

    IF v_payment.course_id IS NOT NULL THEN
        UPDATE public.course_enrollments
        SET status = 'rejected',
            updated_at = v_now
        WHERE course_id = v_payment.course_id
          AND student_id = v_payment.student_id
          AND status NOT IN ('active', 'approved', 'completed', 'enrolled');

        SELECT title INTO v_course_title FROM public.courses WHERE id = v_payment.course_id;

        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            v_payment.student_id,
            'Payment Verification Rejected',
            'Your payment for "' || COALESCE(v_course_title, 'Paid Course') || '" was rejected: ' || v_clean_reason || '. Please start a new payment and submit valid proof.',
            'warning'::public.notification_type,
            '/student/courses/' || v_payment.course_id::text || '/pay'
        );
    END IF;

    RETURN v_payment;
END;
$$;

-- 10. Lock down payments RLS: Students SELECT own only; NO direct INSERT/UPDATE/DELETE (RPCs only)
DROP POLICY IF EXISTS "Students submit payments" ON public.payments;
DROP POLICY IF EXISTS "Admins manage payments" ON public.payments;
DROP POLICY IF EXISTS "Only admins can verify or update payments" ON public.payments;
DROP POLICY IF EXISTS "Payments select policy" ON public.payments;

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

-- Lock down storage.objects upload path strictly to {user_id}/{payment_id}/... for open intents
DROP POLICY IF EXISTS "Students upload own payment proofs" ON storage.objects;
CREATE POLICY "Students upload own payment proofs"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'payment-proofs'
        AND (storage.foldername(name))[1] = auth.uid()::text
        AND EXISTS (
            SELECT 1 FROM public.payments p
            WHERE p.id::text = (storage.foldername(name))[2]
              AND p.student_id = auth.uid()
              AND p.status::text = 'awaiting_proof'
              AND (p.expires_at IS NULL OR p.expires_at > timezone('utc'::text, now()))
        )
    );

GRANT EXECUTE ON FUNCTION public._upi_url_encode(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public._build_upi_link(TEXT, TEXT, BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_payment_intent(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_payment_proof(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_payment(UUID, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_paid_course_payment(UUID, TEXT) TO authenticated;
