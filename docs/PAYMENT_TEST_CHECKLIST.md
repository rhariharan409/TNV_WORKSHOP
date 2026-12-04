# Paid Course Payment Flow — E2E Verification Checklist

Use this checklist to verify the hardened paid-course checkout, bank-statement verification, RLS security, and mobile experience after deploying migrations `000018`, `000019`, and `000020`.

---

## Pre-Flight Setup
- [ ] Run migrations `20240101000018_paid_course_enrollments.sql`, `20240101000019_fix_upi_vpa_setting.sql`, and `20240101000020_harden_payment_flow.sql` in Supabase SQL Editor.
- [ ] Confirm `Storage > payment-proofs` bucket exists and is **Private** (`public = false`, 5 MB limit, `image/jpeg`, `image/png`, `image/webp`).
- [ ] Verify in **Admin Console -> Platform Settings** that `Official Receiver UPI ID` is `9791126662.1@hdfc` and `Account Holder Name` is `TAMILNADU VOLUNTEERS`.
- [ ] Run [payment_flow_security_test.sql](file:///c:/dev/TNV_WORKSHOP_NEW/supabase/tests/payment_flow_security_test.sql) inside Supabase SQL Editor (rolls back cleanly) and verify `ALL 8 HARDENED PAYMENT SECURITY & INTEGRATION ASSERTIONS PASSED!`.

---

## 1. Student Flow (Desktop & Enrolled Course Guard)
- [ ] Log in as a **Student**.
- [ ] Open `/student/available-courses` and click a **Free** course: confirms direct enrollment without redirecting to `/enroll` or `/pay`.
- [ ] Attempt to navigate directly to `/student/courses/<paid_course_id>` before paying: confirms `PaidEnrollmentGuard` blocks course content and displays **Pay ₹{price}**.
- [ ] Click a **Paid** course card or button on Available Courses -> opens `/student/courses/<id>/enroll`.
- [ ] Verify DB-backed cover, title, description, "What You Will Learn", modules outline, price (`₹{price}`), and instructor display cleanly (no hardcoded sample text).
- [ ] Click **Pay ₹{price}** -> opens `/student/courses/<id>/pay`.
- [ ] Verify **no** "Standard UPI QR (Type amount)" tab exists.
- [ ] Verify badge shows: `Payment reference: TNV-XXXXXXX, do not edit the note` and countdown timer (`30:00`).
- [ ] Refresh the page once: confirms `create_payment_intent` returns the **same** `reference_code`, `payment_id`, and snapshotted `expected_amount` (even if the course price is subsequently edited by an admin).
- [ ] Attempt submitting without screenshot AND without UTR -> Submit button disabled / shows clear validation error.
- [ ] Enter an invalid UTR (e.g., `12345`) -> displays 12-digit validation error.
- [ ] Upload a valid `.png`/`.jpg`/`.webp` screenshot (`<= 5 MB`) and/or valid 12-digit UTR -> uploads to `payment-proofs/{user_id}/{payment_id}/...` and transitions status badge to **Under review**.
- [ ] Verify student receives notification `"Payment submitted, verification in progress"` and staff (Master/Super Admin + assigned Admin/Instructor) receive notifications linking to Paid Course Enrollments.

---

## 2. Admin Bank-Statement Verification & Approval
- [ ] Log in as **Admin** (assigned to the course) or **Super Admin** / **Master Admin**.
- [ ] Open **Paid Course Enrollments** from the sidebar (`/admin/paid-enrollments`).
- [ ] Confirm **Pending Approval** tab shows student name, contact, course, expected amount, `TNV-XXXXXXX` reference code, UTR, submitted date, and signed screenshot thumbnail.
- [ ] Click the screenshot thumbnail -> zooms cleanly in modal via fresh signed URL.
- [ ] Click **Verify & Approve**:
  - [ ] Confirm warning text `"Verify in the bank statement, not just the screenshot."` is visible.
  - [ ] Enter the **wrong** bank statement amount (e.g., `₹100` instead of `₹4000`), check confirmation, and submit -> confirms RPC rejects with amount mismatch error and offers **Reject / Request correction**.
  - [ ] Enter the **exact** expected amount, check confirmation, and click **Approve & Unlock Course** -> status moves to **Approved**, `approved_by`/`approved_at` populated, `payment_audit` logs `'approve'`, student is notified, and student immediately unlocks `/student/courses/<id>`.
- [ ] Log in as an **Instructor** assigned to the course -> opens `/instructor/paid-enrollments`, confirms read-only table (no Approve/Reject action buttons).
- [ ] Log in as an **Admin** NOT assigned to the course -> confirms the course's payment is hidden and cannot be approved.
- [ ] Test **Search** (by name/email/ref code/UTR), **Course filter**, **Date filter**, and **Export CSV**.

---

## 3. Rejection & Resubmission
- [ ] On a pending submission, click **Reject**, enter a rejection reason (e.g. `"UTR not found in HDFC statement"`), and submit.
- [ ] Confirm student receives notification and sees **Rejected** status badge with the rejection reason on `/student/courses/<id>/enroll` and `/student/courses/<id>/pay`.
- [ ] Student clicks **Pay ₹{price}** -> a new payment intent (`TNV-...`) is created; submitting a previously used UTR is rejected (`duplicate UTR`), while submitting a new valid UTR / screenshot transitions back to **Under review**.

---

## 4. Expired Intent Handling
- [ ] Allow an `awaiting_proof` intent's `expires_at` to pass (or test by setting `expires_at = now() - interval '1 minute'` in SQL).
- [ ] Reload `/student/courses/<id>/pay` (or attempt submitting proof on expired intent): confirms friendly `"Payment session expired"` state with **Refresh QR & Reference** CTA and that expired intents cannot receive proofs.

---

## 5. Mobile Checkout Verification
- [ ] Open `/student/courses/<id>/pay` on a mobile viewport (<= 768px) and scan the `240px` QR (with 4-module white margin) using **GPay**, **PhonePe**, and **Paytm**.
- [ ] Confirm the pre-filled amount (`am`) and note (`tn = TNV-XXXXXXX`) populate automatically in the UPI app.
- [ ] Tap **"Pay ₹{price} via any UPI app"** on mobile -> launches the UPI app intent with the exact same server-generated `upi_link`.
- [ ] Confirm **"Pay via any UPI app"** button is hidden on desktop (`>= 768px`).
