# TNV Workshop – Complete Workshop Learning Management System (LMS)

[![React 18](https://img.shields.io/badge/React-18.3.1-blue.svg)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue.svg)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8.svg)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%26%20RLS-3ecf8e.svg)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**TNV Workshop** is a production-grade, enterprise-scale Workshop Learning Management System (LMS) specifically designed for modern engineering workshops, outcome-based certifications, and future integration with the broader **TNV Hub** ecosystem.

It provides a dual experience:
1. **Public Discovery Website**: High-conversion landing page with active database offerings, 7-step NPTEL curriculum breakdown, FAQ, and public certificate verification.
2. **Student Learning Portal**: Structured courses, hierarchical modules, Google Drive video lectures, downloadable notes, graded assignments, capstone project repository review, time-constrained proctored examinations, live masterclasses, and verifiable PDF certificate generation.
3. **Administrator Operations Dashboard**: Real-time Recharts analytics, manual UPI payment verification & student enrollment approvals, workshops CRUD, module/session manager, assignment grader, capstone reviewer, examination builder, live session scheduler, attendance marking sheets, certificate issuance/revocation, student complaints manager, and CSV reporting.

---

## 1. Technology Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide React icons
- **State Management & Server Cache**: TanStack React Query (`@tanstack/react-query`)
- **Routing**: React Router DOM v6
- **Database & Authentication**: Supabase, PostgreSQL 15, Row Level Security (RLS)
- **Analytics & Visualizations**: Recharts
- **PDF Generation**: jsPDF (with high-res vector rendering, signature blocks, and verification codes)
- **Deployment**: Vercel (Frontend), Supabase (Database, Auth, and Storage)

---

## 2. Database Schema (32 Entities)

The PostgreSQL database is organized into 32 relational entities defined in `supabase/migrations/`:

| # | Table Name | Purpose |
|---|------------|---------|
| 1 | `profiles` | Extended user identity (College, department, year, role, suspension status) |
| 2 | `workshops` | Workshop offerings, capacity, pricing, duration, instructor profile |
| 3 | `workshop_enrollments` | Student enrollment state machine (`registered`, `payment_pending`, `payment_verification_pending`, `approved`, `rejected`, `suspended`) |
| 4 | `payments` | Transaction references, UPI receipts, verification audit logs |
| 5 | `courses` | Specific courses mapped to workshops |
| 6 | `course_enrollments` | Course-level tracking and progress milestones |
| 7 | `modules` | Sequenced modules within a course (NPTEL-style) |
| 8 | `sessions` | Sessions inside modules (Lectures, readings, lab exercises) |
| 9 | `video_lectures` | Google Drive lecture embed links and duration |
| 10 | `learning_materials` | Downloadable PDF handouts, slides, and external references |
| 11 | `session_progress` | Granular student completion per session |
| 12 | `assignments` | Assignment briefs, max marks, passing marks, deadlines |
| 13 | `assignment_questions` | Individual assignment questions and criteria |
| 14 | `assignment_submissions` | Student code solutions, GitHub URLs, evaluator marks, and feedback |
| 15 | `quizzes` | Module-level self-assessments |
| 16 | `quiz_questions` | Multiple-choice questions with server-side validation |
| 17 | `quiz_attempts` | Student quiz attempt records |
| 18 | `quiz_answers` | Granular question-level student selections |
| 19 | `projects` | Capstone project briefs and requirements |
| 20 | `project_submissions` | GitHub repo URL, live demo URL, status, and marks |
| 21 | `examinations` | Proctored qualification exams with timer durations |
| 22 | `exam_questions` | Exam MCQs and option arrays |
| 23 | `exam_attempts` | Proctored exam attempt sessions and scores |
| 24 | `exam_answers` | Granular answer submissions |
| 25 | `live_sessions` | Scheduled Google Meet / Zoom masterclasses |
| 26 | `attendance` | Live session student attendance logs (`present`, `absent`, `excused`) |
| 27 | `certificates` | Official certificates with unique alphanumeric codes (`TNV-YYYY-XXXXXXXX`) |
| 28 | `feedback` | Complaints, technical bug reports, and suggestions with admin replies |
| 29 | `notifications` | Real-time in-app user notifications |
| 30 | `activity_logs` | Audit trail for security and grading operations |
| 31 | `admin_settings` | Dynamic runtime settings (WhatsApp link, UPI ID, helpline numbers) |
| 32 | `certificate_templates`| Certificate signatory configurations and eligibility thresholds |

---

## 3. SQL Migrations

Located in `supabase/migrations/`:
- `20240101000000_initial_schema.sql` – All 32 tables, foreign keys, cascades, enums, and performance indexes.
- `20240101000001_security_policies.sql` – Row Level Security (RLS) policies protecting student privacy and payment access controls.
- `20240101000002_functions_and_triggers.sql` – Stored procedures, auth signup profile trigger, server-side quiz & exam scoring RPCs, and certificate eligibility validator.
- `20240101000003_seed_data.sql` – Production-ready seed data containing workshops, courses, modules, Google Drive lectures, assignments, quizzes, and live sessions.

---

## 4. Local Development Setup

### Prerequisites
- Node.js v18 or higher (tested on Node v24)
- npm or pnpm

### Step 1: Clone and Install Dependencies
```bash
git clone <repository-url>
cd TNV_WORKSHOP_NEW
npm install
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Edit `.env` with your Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_NAME="TNV Workshop"
VITE_APP_URL=http://localhost:5173
VITE_DEFAULT_WHATSAPP_URL=https://chat.whatsapp.com/TNVWorkshop2024DevCommunity
```

> **Note**: Even without connecting to a live Supabase project initially, the application includes a **Full Reactive Local State Provider**. All buttons, forms, student payments, admin approvals, exams, and PDF certificate downloads work out of the box!

### Step 3: Run the Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:5173`.

### Step 4: Build for Production
```bash
npm run build
```

---

## 5. Supabase Setup Instructions

1. Sign up or log in at [supabase.com](https://supabase.com).
2. Create a new project called `tnv-workshop-lms`.
3. Navigate to **SQL Editor** in the Supabase Dashboard.
4. Execute the migration scripts sequentially:
   - Run `supabase/migrations/20240101000000_initial_schema.sql`
   - Run `supabase/migrations/20240101000001_security_policies.sql`
   - Run `supabase/migrations/20240101000002_functions_and_triggers.sql`
   - Run `supabase/migrations/20240101000003_seed_data.sql`
5. Go to **Project Settings > API**, copy your `URL` and `anon public key`, and paste them into your `.env` file.

### Admin Account Creation in Supabase
To grant administrator access to a user in Supabase:
1. Register a user in the frontend or through the Supabase **Authentication** panel.
2. In the **SQL Editor**, execute:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'your-admin-email@tnvworkshop.edu.in';
   ```

---

## 6. Default Demo Credentials

For quick evaluation and testing of all role permissions, use the quick-fill buttons on `/login` or the top preview banner:
- **Student Account**: `student@tnvworkshop.edu.in` (Password: `DemoStudent123!`)
- **Admin Account**: `admin@tnvworkshop.edu.in` (Password: `DemoAdmin123!`)

---

## 7. Production Deployment on Vercel

1. Push this repository to GitHub.
2. Import the project into [Vercel](https://vercel.com).
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_URL`
4. Deploy! Vercel will build the Vite React application and serve it globally with edge caching.

---

## 8. Future TNV Hub Architecture

The TNV Workshop application is architected for modular integration into the future **TNV Hub** ecosystem:
- Auth logic is decoupled inside `src/context/AuthContext.tsx`.
- User profiles maintain universal identifiers (`UUID`).
- APIs and service providers are abstracted behind `src/lib/dataProvider.ts`, ready for future SSO (Single Sign-On) and OAuth2 providers.

---

## 9. Batch System

The **Batch-Based Learning** system runs alongside self-paced courses without altering self-paced flows (`courses.delivery_mode` defaults to `'self_paced'`). Self-paced pages (**Available Courses**, **My Courses**, **Certificates**, and **Live Sessions**) explicitly filter out batch courses and `batch_id` records.

### Data Model (Migrations `000040`–`000048`)

| Table / Extension | Purpose |
|---|---|
| `courses.delivery_mode` | `'self_paced'` (default) or `'batch'` |
| `batches` | Cohort dates (`starts_on`, `ends_on`, `enrollment_opens_at`, `enrollment_closes_at` in UTC), `timezone` (default `'Asia/Kolkata'`), seat capacity, hold duration, waitlist flag, late penalty rules, `pass_credits`, `min_attendance_percent`, `finalized_at`, `results_published_at`, `leaderboard_hide_names` |
| `batch_enrollments` | Cohort seat lifecycle (`reserved`, `confirmed`, `waitlisted`, `cancelled`, `expired`, `completed`, `removed`), FIFO waitlist order, `reserved_until`, `payment_id`, `refund_followup_needed` |
| `batch_items` | Single timeline linking `'lesson'`, `'live_class'`, `'assignment'`, and `'exam'` rows via `ref_id` with `opens_at`, `closes_at`, `credits_max`, `is_mandatory`, `feed_sequence` |
| `batch_credit_ledger` & `batch_credit_audit` | Per-item upserted credits (`present`, `late`, `absent`, `excused`, `submitted`, `submitted_late`, `missed`, `graded`, `override`) plus immutable manual override reasons |
| `batch_excuse_requests` | Student absence excuse submissions (`pending`, `approved`, `rejected`) |
| `batch_calendar_tokens` | Revocable per-student private ICS feed tokens (CSPRNG tokens stored only as SHA-256 `token_hash`) |
| `batch_notification_log` & `batch_schedule_changes` | Deduplicated reminder logs and schedule reschedule audit history |
| `batch_email_outbox` & `batch_scheduler_runs` | Reliable queued email dispatch with exponential backoff + scheduler execution telemetry |
| `batch_recording_views` | Optional recording partial-credit view log |
| Reused tables (`live_sessions`, `assignments`, `examinations`, `certificates`, `payments`, `leaderboard_snapshots`) | Extended additively with nullable `batch_id` (plus `payments.refund_status`, `refund_reference`, `refunded_at`) while preserving global UTR uniqueness and `payment_audit` immutability |

### How Scheduling & Time-Gated Release Work

1. **Server-Authoritative Time (`p_now`)**: Every time-sensitive timestamp is stored as UTC `timestamptz` and formatted in `batch.timezone`. All access RPCs (`get_student_batch_home`, `batch_log_join`, `batch_submit_check_in`, `batch_get_live_meeting_link`, `batch_submit_assignment`, `batch_start_exam`) evaluate `COALESCE(p_now, now())` inside `SECURITY DEFINER` Postgres functions and reject requests before `opens_at` or after close windows.
2. **Skew-Resistant Client Display**: `src/hooks/useServerClock.ts` fetches `get_server_time()`, calculates the offset against `Date.now()`, and drives countdowns/badges consistently even if the student's device clock is skewed.
3. **Reschedules & Calendar Sync**: Moving an item writes to `batch_schedule_changes`, increments `feed_sequence` and `calendar_feed_version`, notifies students in-app + via email, and serves updated `SEQUENCE` values on `GET /api/batch-calendar?batchId=...&token=...`.

### Enabling `pg_cron` & `pg_net` in Supabase

1. Run migrations `20240101000040` through `20240101000048` in numerical order in the Supabase SQL Editor.
2. In **Supabase Dashboard -> Database -> Extensions**, enable **`pg_cron`** and **`pg_net`**.
3. If `pg_cron` was enabled after running `000043`, re-run the `cron.schedule` section of `supabase/migrations/20240101000043_batch_learning_part1b_pg_cron.sql` to register:
   - `batch-minute-tick` (`* * * * *`) — expires overdue seat holds, promotes waitlisted students FIFO, activates running batches, and queues opening/24h/1h reminder notifications.
   - `batch-close-items-tick` (`*/5 * * * *`) — closes missed deadlines (`0` credits) and unlogged ended live classes (`absent`).
   - `batch-dispatch-emails` (`* * * * *`) — dispatches queued `batch_email_outbox` rows via `pg_net` -> `batch-send-emails`.
   - `batch-nightly-reconcile` (`30 18 * * *`) — nightly full ledger recalculation and waitlist reconciliation.
4. Set the `pg_net` database parameters once (replace placeholders):
   ```sql
   ALTER DATABASE postgres SET app.supabase_functions_url = 'https://<your-project-ref>.supabase.co/functions/v1';
   ALTER DATABASE postgres SET app.service_role_key = '<your-service-role-key>';
   ```

### Required Environment Variables & Secrets

- **Frontend / Vercel (public safe keys only — never place service role or SMTP secrets here)**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_APP_URL` / `VITE_SITE_URL`
- **Vercel Server API (`api/batch-calendar.js`, `api/instructor/*`)**:
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`
- **Supabase Edge Functions (`npx supabase secrets set ...`)**:
  - `GMAIL_USER` — Gmail sender account
  - `GMAIL_APP_PASSWORD` — Gmail 16-character App Password (SMTP port `465` TLS)
  - `SITE_URL` — Deployed public HTTPS origin for verification links (never localhost)
  - `SITE_NAME` / `CERT_ISSUER_NAME` — Optional brand overrides
  - Deploy edge functions:
    ```bash
    npx supabase functions deploy batch-send-emails --no-verify-jwt --project-ref <your-project-ref>
    npx supabase functions deploy auto-issue-and-email-certificate --project-ref <your-project-ref>
    ```

### Running Tests & Build

```bash
# Run all 95+ unit & integration checks (seat race, fake-clock simulation, credit math, security & regression checks)
npm test

# TypeScript check + production Vite bundle
npm run build
```

### Manual Test Plan

1. **Course & Schedule Setup**: Create a `batch` course in **Courses -> Create**, configure seats/fees/credit rules/hide-names leaderboard, and apply **Auto-Schedule Wizard** plus CSV/ICS upload. Confirm no duplicate items appear when re-running.
2. **Free, Paid Hold & Waitlist**: Enroll a student in a free batch (confirmed immediately), reserve a paid batch (verify countdown, UPI payment intent, proof upload, and admin approval in **Paid Enrollments -> Batch Payments**), and fill capacity to verify waitlist signup and automatic promotion when a hold expires or seat opens.
3. **Time-Gated Access & Skewed Clock**: Before an item's `opens_at`, confirm locked badge + countdown and verify direct API queries cannot bypass `opens_at`. Verify live class check-in code opens on time and late join records `'late'` (50% credits).
4. **Credits, Excuses & Overrides**: Submit an excuse request and approve it (verify item is excluded from denominator); grade a late assignment and verify daily penalty; apply an audited credit override; edit batch pass credits and confirm affected-student recalculation prompt.
5. **Finalize, Certificates & Leaderboard**: After `ends_on`, open **Finalize Batch** preview (verify pass/fail counts, borderline, and mandatory failures), confirm finalize, verify student notifications, issue & email batch certificates (`Batch Certificates`), verify on `/verify-certificate/:id` (showing batch name + dates), and check **Batch Home -> Leaderboard** with `Hide names` toggled on/off.
6. **Reports, Cancellation & Manual Refunds**: Export all 5 reports in CSV and `.xlsx` on **Admin -> Reports**. Cancel a paid batch or remove a paid student, verify `'refund_due'` in `payment_audit` and **Paid Enrollments -> Batch Refunds**, then click **Mark Refunded** and verify student notification.

---

## Changing the website name or logo

1. **Update Brand Constants (src/config/brand.ts)**: Edit SITE_NAME, SITE_NAME_TA, SITE_TAGLINE, ORG_NAME, ORG_NAME_TA, and CERT_ISSUER_NAME in src/config/brand.ts (and optionally set SITE_NAME and CERT_ISSUER_NAME in Supabase Edge Function secrets for server-generated emails).
2. **Replace Files in /public/brand**: Replace logo-mark.png, logo-mark.svg, logo-full.png, logo-full.svg, logo-mark-on-dark.png, logo-mark-on-dark.svg, avicon.svg, pple-touch-icon.png, and og-image.png following the guidelines in public/brand/README.md. All UI logos, certificates, browser tabs, favicons, and metadata update automatically without component edits.

## Multilingual Layout & Screenshot Check (Dev-Only)

Use scripts/i18n-screenshots.mjs to capture public and portal pages across all supported languages (en, 	a, hi, 	e, ml) at ðpx and d0px widths and flag any horizontal overflow:

\ash
# 1. Start the dev server in another terminal
npm run dev

# 2. Capture public pages (no Playwright dependency added to package.json)
npx -p playwright node scripts/i18n-screenshots.mjs

# 3. Optional: include protected student & admin pages
SCREENSHOT_STUDENT_EMAIL=student@example.com SCREENSHOT_STUDENT_PASSWORD=... \
SCREENSHOT_ADMIN_EMAIL=admin@example.com SCREENSHOT_ADMIN_PASSWORD=... \
  npx -p playwright node scripts/i18n-screenshots.mjs
\\n
Screenshots are saved to 	mp/i18n-screenshots/<lang>/.
