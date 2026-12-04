-- ==============================================================================
-- Migration: 20240101000019_fix_upi_vpa_setting.sql
-- Purpose  : Replace legacy placeholder VPA 'tnvworkshop@okhdfcbank' seeded by
--            000003_seed_data.sql with official organization UPI & bank details.
-- Safe to re-run: Idempotent UPSERT updating only missing or legacy placeholder values.
-- ==============================================================================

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
WHERE COALESCE(NULLIF(TRIM(BOTH '"' FROM public.admin_settings.value::text), ''), '') = ''
   OR LOWER(TRIM(BOTH '"' FROM public.admin_settings.value::text)) = 'tnvworkshop@okhdfcbank';
