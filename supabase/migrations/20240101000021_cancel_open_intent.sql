-- ==============================================================================
-- Migration: 20240101000021_cancel_open_intent.sql
-- Purpose  : Allow a student to cancel their own unsubmitted 'awaiting_proof'
--            payment intent (e.g. if course price changed) so create_payment_intent
--            can issue a new intent at the updated price, while keeping snapshot
--            immutability on existing intents.
-- Safe to re-run: CREATE OR REPLACE FUNCTION + GRANT EXECUTE.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.cancel_open_payment_intent(p_payment_id UUID)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_payment public.payments;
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
        RAISE EXCEPTION 'Forbidden: Cannot cancel another user''s payment intent';
    END IF;

    IF v_payment.status::text <> 'awaiting_proof' THEN
        RAISE EXCEPTION 'Only open awaiting_proof intents can be cancelled';
    END IF;

    PERFORM set_config('app.payment_audit_action', 'cancel_intent', true);
    PERFORM set_config('app.payment_audit_notes', 'Student cancelled open intent to refresh price/QR', true);

    UPDATE public.payments
    SET status = 'rejected'::public.payment_status,
        rejection_reason = 'Cancelled by student to refresh checkout',
        updated_at = timezone('utc'::text, now())
    WHERE id = p_payment_id
      AND student_id = v_uid
      AND status::text = 'awaiting_proof'
    RETURNING * INTO v_payment;

    RETURN v_payment;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cancel_open_payment_intent(UUID) TO authenticated;
