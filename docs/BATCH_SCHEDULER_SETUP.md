# Batch Scheduler & Outbox Setup Guide

This document describes the manual Supabase and hosting setup required for Phase 1 Part 1B of the Batch-Based Learning system (`000040`–`000043`).

## 1. Migrations to Apply (in Order)

Run these migrations against your Supabase database (never edit old migrations `000001`–`000039`):

1. `supabase/migrations/20240101000040_batch_learning_part1a_schema.sql`
2. `supabase/migrations/20240101000041_batch_learning_part1a_rpcs.sql`
3. `supabase/migrations/20240101000042_batch_learning_part1b_rls_and_outbox.sql`
4. `supabase/migrations/20240101000043_batch_learning_part1b_pg_cron.sql`

## 2. Enable `pg_cron` and `pg_net` in Supabase

Migration `000043` attempts `CREATE EXTENSION IF NOT EXISTS pg_cron` and `pg_net` inside guarded `DO` blocks so it does not fail if dashboard permissions are required. Verify in **Supabase Dashboard -> Database -> Extensions** that both:

- `pg_cron`
- `pg_net`

are enabled. If `pg_cron` was not enabled when `000043` first ran, enable `pg_cron` and re-run step 6 of `000043` (which uses `cron.unschedule` + `cron.schedule` idempotently) to register all 4 jobs:

- `batch-minute-tick` (`* * * * *`) -> `SELECT public.batch_cron_minute_tick();`
- `batch-close-items-tick` (`*/5 * * * *`) -> `SELECT public.batch_cron_close_items_tick();`
- `batch-dispatch-emails` (`* * * * *`) -> `SELECT public.batch_cron_dispatch_emails();`
- `batch-nightly-reconcile` (`30 18 * * *` = 00:00 IST) -> `SELECT public.batch_cron_nightly_reconcile();`

## 3. Deploy the `batch-send-emails` Edge Function

Ensure `GMAIL_USER` and `GMAIL_APP_PASSWORD` are set in Supabase secrets (do not put secrets in Vite/frontend env vars):

```bash
npx supabase secrets set GMAIL_USER=your-account@gmail.com GMAIL_APP_PASSWORD=your-16-char-app-password --project-ref <your-project-ref>
npx supabase functions deploy batch-send-emails --no-verify-jwt --project-ref <your-project-ref>
```

> Why `--no-verify-jwt`? `batch-send-emails` explicitly verifies `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>` inside Deno so `pg_net` background triggers cannot be invoked by anonymous or student JWTs.

### Configure `pg_net` Dispatch Settings

`batch_cron_dispatch_emails()` reads two optional database settings so no secrets live in migration files:

- `app.supabase_functions_url`: e.g. `https://<your-project-ref>.supabase.co/functions/v1`
- `app.service_role_key`: your Supabase `service_role` key

Configure them once in Postgres (as database owner / superuser in the SQL Editor, or alter role `postgres` settings):

```sql
ALTER DATABASE postgres SET app.supabase_functions_url = 'https://<your-project-ref>.supabase.co/functions/v1';
ALTER DATABASE postgres SET app.service_role_key = '<your-service-role-key>';
```

If either setting is unset, `batch_cron_dispatch_emails()` records `status = 'skipped'` in `batch_scheduler_runs` instead of failing noisily.

## 4. Important Hosting & Email Limits

1. **Do NOT use Vercel Hobby Cron for batch automation**: Vercel Hobby accounts only permit daily cron schedules and cannot run every-minute (`* * * * *`) or 5-minute (`*/5 * * * *`) jobs for seat hold expiration, item open/close transitions, and outbox email dispatch. All recurring scheduling runs inside Supabase `pg_cron` -> `pg_net` -> `batch-send-emails`.
2. **Gmail SMTP Daily Limit (~500 recipients/day)**: Standard Gmail SMTP (`smtp.gmail.com:465`) enforces a ceiling of roughly **500 emails per 24 hours**. `batch_email_outbox` + `get_scheduler_health()` tracks `sent_last_24h` and retries failed rows with exponential backoff (`2^attempts` minutes, capped at 60 minutes, up to 5 attempts). When daily cohort volume grows beyond ~300-400 emails/day, swap the transporter inside `supabase/functions/batch-send-emails/index.ts` and `send-certificate-email/index.ts` to a dedicated transactional email provider (Resend, Postmark, or Amazon SES) without changing database or UI code.
