-- ==============================================================================
-- SQL Integration & Security Test Suite for Hardened Payment Flow
-- Run inside a transaction (rolls back cleanly so no test data persists).
-- Covers all Requirement 6 security assertions:
--   1. Student cannot update their own payment status or amount (RLS blocks)
--   2. Student cannot create intent for a free or already-enrolled course
--   3. Duplicate UTR is rejected
--   4. Approving with wrong amount fails
--   5. Admin outside course scope cannot approve
--   6. Double approval is idempotent and creates no duplicate enrollments/audit rows
--   7. Price change after intent creation preserves old snapshotted expected_amount
--   8. Approved enrollment on paid course cannot exist without an approved payment
-- ==============================================================================

BEGIN;

DO $$
DECLARE
    v_master_id UUID;
    v_admin_in_scope UUID := gen_random_uuid();
    v_admin_out_scope UUID := gen_random_uuid();
    v_student_id UUID := gen_random_uuid();
    v_student2_id UUID := gen_random_uuid();
    v_paid_course_id UUID := gen_random_uuid();
    v_free_course_id UUID := gen_random_uuid();
    v_intent JSONB;
    v_intent2 JSONB;
    v_payment_id UUID;
    v_payment2_id UUID;
    v_audit_count INT;
    v_enr_count INT;
    v_err TEXT;
BEGIN
    -- Create isolated test users in auth.users & profiles (if profiles FK references auth.users)
    INSERT INTO auth.users (id, email) VALUES
        (v_admin_in_scope, 'test-admin-in@tnv.local'),
        (v_admin_out_scope, 'test-admin-out@tnv.local'),
        (v_student_id, 'test-student1@tnv.local'),
        (v_student2_id, 'test-student2@tnv.local')
    ON CONFLICT DO NOTHING;

    INSERT INTO public.profiles (id, email, full_name, role, role_level) VALUES
        (v_admin_in_scope, 'test-admin-in@tnv.local', 'Scoped Admin', 'admin', 4),
        (v_admin_out_scope, 'test-admin-out@tnv.local', 'Other Admin', 'admin', 4),
        (v_student_id, 'test-student1@tnv.local', 'Student One', 'student', 1),
        (v_student2_id, 'test-student2@tnv.local', 'Student Two', 'student', 1)
    ON CONFLICT (id) DO NOTHING;

    -- Test courses
    INSERT INTO public.courses (id, title, slug, is_paid, price, is_published, status)
    VALUES
        (v_paid_course_id, 'Hardened Paid Course', 'hardened-paid-' || v_paid_course_id::text, TRUE, 4000, TRUE, 'published'),
        (v_free_course_id, 'Free Course', 'free-' || v_free_course_id::text, FALSE, 0, TRUE, 'published');

    -- Assign v_admin_in_scope ONLY to v_paid_course_id
    INSERT INTO public.course_admins (course_id, admin_id) VALUES (v_paid_course_id, v_admin_in_scope);

    -- Impersonate Student 1
    PERFORM set_config('request.jwt.claim.sub', v_student_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    -- TEST 2a: Student cannot create intent for FREE course
    BEGIN
        PERFORM public.create_payment_intent(v_free_course_id);
        RAISE EXCEPTION 'FAIL: Free course intent should have been rejected';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT LIKE '%free course%' THEN RAISE; END IF;
    END;

    -- Create intent for paid course (price = 4000 -> expected_amount = 400000 paise)
    v_intent := public.create_payment_intent(v_paid_course_id);
    v_payment_id := (v_intent->>'payment_id')::UUID;
    IF (v_intent->>'expected_amount')::BIGINT <> 400000 THEN
        RAISE EXCEPTION 'FAIL: expected_amount snapshot mismatch (%)', v_intent->>'expected_amount';
    END IF;

    -- TEST 7: Price change after intent keeps old snapshotted expected_amount
    RESET ROLE;
    UPDATE public.courses SET price = 5500 WHERE id = v_paid_course_id;
    SET LOCAL ROLE authenticated;
    v_intent2 := public.create_payment_intent(v_paid_course_id);
    IF (v_intent2->>'payment_id')::UUID <> v_payment_id OR (v_intent2->>'expected_amount')::BIGINT <> 400000 THEN
        RAISE EXCEPTION 'FAIL: Open intent did not preserve snapshotted expected_amount';
    END IF;

    -- TEST 1: Student cannot update their own payment status or amount directly
    BEGIN
        UPDATE public.payments SET status = 'approved', expected_amount = 1 WHERE id = v_payment_id;
        -- Under RLS without UPDATE policy, 0 rows updated; check status unchanged
        RESET ROLE;
        IF EXISTS (SELECT 1 FROM public.payments WHERE id = v_payment_id AND status::text = 'approved') THEN
            RAISE EXCEPTION 'FAIL: Student direct UPDATE modified payment status!';
        END IF;
        SET LOCAL ROLE authenticated;
    EXCEPTION WHEN insufficient_privilege THEN
        NULL; -- expected
    END;

    -- TEST 8: Approved enrollment on paid course cannot exist without approved payment
    RESET ROLE;
    BEGIN
        INSERT INTO public.course_enrollments (course_id, student_id, status)
        VALUES (v_paid_course_id, v_student2_id, 'active');
        RAISE EXCEPTION 'FAIL: Direct active enrollment without approved payment should fail';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT LIKE '%requires an approved payment%' THEN RAISE; END IF;
    END;

    -- Submit proof as Student 1
    SET LOCAL ROLE authenticated;
    PERFORM public.submit_payment_proof(v_payment_id, NULL, '123456789012');

    -- TEST 3: Duplicate UTR rejected for Student 2
    PERFORM set_config('request.jwt.claim.sub', v_student2_id::text, true);
    v_intent2 := public.create_payment_intent(v_paid_course_id);
    v_payment2_id := (v_intent2->>'payment_id')::UUID;
    BEGIN
        PERFORM public.submit_payment_proof(v_payment2_id, NULL, '123456789012');
        RAISE EXCEPTION 'FAIL: Duplicate UTR should have been rejected';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT LIKE '%already been used%' THEN RAISE; END IF;
    END;

    -- TEST 5: Out-of-scope admin cannot approve
    PERFORM set_config('request.jwt.claim.sub', v_admin_out_scope::text, true);
    BEGIN
        PERFORM public.approve_payment(v_payment_id, 4000, 'Out of scope test');
        RAISE EXCEPTION 'FAIL: Out-of-scope admin approval should fail';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT LIKE '%not in scope%' THEN RAISE; END IF;
    END;

    -- TEST 4: Approving with wrong amount fails
    PERFORM set_config('request.jwt.claim.sub', v_admin_in_scope::text, true);
    BEGIN
        PERFORM public.approve_payment(v_payment_id, 3500, 'Wrong amount');
        RAISE EXCEPTION 'FAIL: Wrong received_amount approval should fail';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT LIKE '%Amount mismatch%' THEN RAISE; END IF;
    END;

    -- Approve with exact expected amount (4000)
    PERFORM public.approve_payment(v_payment_id, 4000, 'Verified in HDFC statement');

    -- TEST 6: Double approval is idempotent & does not duplicate enrollment or approval audit
    PERFORM public.approve_payment(v_payment_id, 4000, 'Second click');
    RESET ROLE;
    SELECT COUNT(*) INTO v_enr_count
    FROM public.course_enrollments
    WHERE course_id = v_paid_course_id AND student_id = v_student_id AND status = 'active';
    IF v_enr_count <> 1 THEN
        RAISE EXCEPTION 'FAIL: Expected 1 active enrollment, got %', v_enr_count;
    END IF;

    SELECT COUNT(*) INTO v_audit_count
    FROM public.payment_audit
    WHERE payment_id = v_payment_id AND action = 'approve';
    IF v_audit_count <> 1 THEN
        RAISE EXCEPTION 'FAIL: Expected 1 approve audit entry, got %', v_audit_count;
    END IF;

    -- TEST 2b: Already-enrolled student cannot create new payment intent
    SET LOCAL ROLE authenticated;
    PERFORM set_config('request.jwt.claim.sub', v_student_id::text, true);
    BEGIN
        PERFORM public.create_payment_intent(v_paid_course_id);
        RAISE EXCEPTION 'FAIL: Already-enrolled student should not create payment intent';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM NOT LIKE '%already approved%' THEN RAISE; END IF;
    END;

    RAISE NOTICE 'ALL 8 HARDENED PAYMENT SECURITY & INTEGRATION ASSERTIONS PASSED!';
END $$;

ROLLBACK;
