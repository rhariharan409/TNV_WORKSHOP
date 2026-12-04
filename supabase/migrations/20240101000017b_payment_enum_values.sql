-- ==============================================================================
-- Migration: 20240101000017b_payment_enum_values.sql
-- Purpose  : Add all new public.payment_status enum values in their own
--            migration / transaction BEFORE migrations 18-21 reference them
--            (prevents PostgreSQL 55P04: unsafe use of new enum value in the
--            same transaction).
-- Safe to re-run: Every statement uses ADD VALUE IF NOT EXISTS.
-- ==============================================================================

ALTER TYPE public.payment_status ADD VALUE IF NOT EXISTS 'approved';
ALTER TYPE public.payment_status ADD VALUE IF NOT EXISTS 'awaiting_proof';
ALTER TYPE public.payment_status ADD VALUE IF NOT EXISTS 'pending_review';
ALTER TYPE public.payment_status ADD VALUE IF NOT EXISTS 'expired';
