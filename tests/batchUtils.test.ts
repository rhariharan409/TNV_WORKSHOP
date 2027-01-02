import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeAssignmentCredits,
  computeBatchLateAttendanceStatus,
  computeExamCredits,
  computeLiveAttendanceCredits,
  computeOutboxNextRetryMinutes,
  computeServerClockOffsetMs,
  evaluateBatchAssignmentSubmissionWindow,
  evaluateBatchEnrollmentRequest,
  evaluateBatchItemLockState,
  evaluateBatchPassStatusAdvisor,
  exportBatchApplicantsCsv,
  exportBatchCreditsCsv,
  formatBatchDateTime,
  formatCountdownDuration,
  formatOpensAtBadge,
  generateDefaultBatchScheduleItems,
  getAdjustedServerNowMs,
  getBatchCatalogCardState,
  isGmailDailyLimitWarning,
  matchesDeliveryMode,
  normalizeBatchTimelineForDraft,
  splitSelfPacedAndBatchPayments,
  validateBatchPublishConfig,
} from '../src/lib/batchUtils.ts';
import { buildBatchIcsString, parseIcsEvents } from '../src/lib/batchIcs.js';
import {
  buildBatchCalendarCSVTemplate,
  generateBatchWizardSchedulePreview,
  validateParsedScheduleMatrix,
} from '../src/lib/batchCalendarUtils.ts';
import {
  buildBatchReportRows,
  buildCsvContentFromReport,
} from '../src/lib/batchReportsExport.ts';
import { formatBatchCertificateDateRange } from '../supabase/functions/_shared/certificatePdfRenderer.js';
import {
  buildCertificateDataFromRecord,
  generateCertificatePDF,
} from '../src/lib/certificateGenerator.ts';

test('matchesDeliveryMode defaults to self_paced and excludes batch courses and batch rows', () => {
  assert.equal(matchesDeliveryMode({ delivery_mode: 'self_paced' }), true);
  assert.equal(matchesDeliveryMode({ delivery_mode: undefined }), true);
  assert.equal(matchesDeliveryMode({ delivery_mode: 'batch' }), false);
  assert.equal(matchesDeliveryMode({ delivery_mode: 'batch' }, 'batch'), true);
  assert.equal(matchesDeliveryMode({ delivery_mode: 'batch' }, 'all'), true);

  assert.equal(matchesDeliveryMode({ batch_id: 'batch-1' }), false);
  assert.equal(matchesDeliveryMode({ course: { delivery_mode: 'batch' } }), false);
  assert.equal(matchesDeliveryMode({ batch_id: 'batch-1', course: { delivery_mode: 'batch' } }, 'all'), true);
});

test('evaluateBatchEnrollmentRequest handles free confirm, paid hold reservation, waitlist, and BATCH_FULL', () => {
  const base = {
    seatsTotal: 40,
    batchStatus: 'open',
    enrollmentOpensAt: '2026-01-01T00:00:00Z',
    enrollmentClosesAt: '2026-12-31T23:59:59Z',
    now: new Date('2026-06-01T10:00:00Z'),
  };

  const freeOk = evaluateBatchEnrollmentRequest({
    ...base,
    seatsUsed: 10,
    isPaid: false,
    requiresApproval: false,
    waitlistEnabled: true,
  });
  assert.equal(freeOk.allowed, true);
  assert.equal(freeOk.code, 'CONFIRMED');
  assert.equal(freeOk.nextStatus, 'confirmed');

  const paidHold = evaluateBatchEnrollmentRequest({
    ...base,
    seatsUsed: 39,
    isPaid: true,
    requiresApproval: false,
    waitlistEnabled: true,
    seatHoldHours: 48,
  });
  assert.equal(paidHold.allowed, true);
  assert.equal(paidHold.code, 'RESERVED');
  assert.equal(paidHold.nextStatus, 'reserved');
  assert.equal(paidHold.reservedUntilIso, '2026-06-03T10:00:00.000Z');

  const waitlisted = evaluateBatchEnrollmentRequest({
    ...base,
    seatsUsed: 40,
    isPaid: true,
    requiresApproval: false,
    waitlistEnabled: true,
  });
  assert.equal(waitlisted.allowed, true);
  assert.equal(waitlisted.code, 'WAITLISTED');
  assert.equal(waitlisted.nextStatus, 'waitlisted');

  const fullRejected = evaluateBatchEnrollmentRequest({
    ...base,
    seatsUsed: 40,
    isPaid: false,
    requiresApproval: false,
    waitlistEnabled: false,
  });
  assert.equal(fullRejected.allowed, false);
  assert.equal(fullRejected.code, 'BATCH_FULL');

  const closedWindow = evaluateBatchEnrollmentRequest({
    ...base,
    seatsUsed: 0,
    isPaid: false,
    requiresApproval: false,
    waitlistEnabled: true,
    now: new Date('2027-01-05T00:00:00Z'),
  });
  assert.equal(closedWindow.allowed, false);
  assert.equal(closedWindow.code, 'WINDOW_CLOSED');
});

test('computeBatchLateAttendanceStatus uses batch late_after_minutes instead of fixed 15 min', () => {
  const opensAt = '2026-06-01T10:00:00Z';
  assert.equal(
    computeBatchLateAttendanceStatus({
      opensAt,
      effectiveJoinAt: '2026-06-01T10:09:00Z',
      lateAfterMinutes: 10,
    }),
    'present'
  );
  assert.equal(
    computeBatchLateAttendanceStatus({
      opensAt,
      effectiveJoinAt: '2026-06-01T10:11:00Z',
      lateAfterMinutes: 10,
    }),
    'late'
  );
});

test('evaluateBatchAssignmentSubmissionWindow enforces opens_at, closes_at, and late_cutoff_days', () => {
  const opensAt = '2026-06-01T09:00:00Z';
  const closesAt = '2026-06-05T18:00:00Z';

  assert.deepEqual(
    evaluateBatchAssignmentSubmissionWindow({
      opensAt,
      closesAt,
      lateCutoffDays: 3,
      now: new Date('2026-06-01T08:59:00Z'),
    }),
    { allowed: false, errorCode: 'ASSIGNMENT_NOT_OPEN' }
  );

  assert.deepEqual(
    evaluateBatchAssignmentSubmissionWindow({
      opensAt,
      closesAt,
      lateCutoffDays: 3,
      now: new Date('2026-06-05T17:00:00Z'),
    }),
    { allowed: true, status: 'submitted' }
  );

  assert.deepEqual(
    evaluateBatchAssignmentSubmissionWindow({
      opensAt,
      closesAt,
      lateCutoffDays: 3,
      now: new Date('2026-06-07T12:00:00Z'),
    }),
    { allowed: true, status: 'late' }
  );

  assert.deepEqual(
    evaluateBatchAssignmentSubmissionWindow({
      opensAt,
      closesAt,
      lateCutoffDays: 3,
      now: new Date('2026-06-08T18:01:00Z'),
    }),
    { allowed: false, errorCode: 'ASSIGNMENT_WINDOW_CLOSED' }
  );
});

test('splitSelfPacedAndBatchPayments isolates batch payments into their own tab', () => {
  const res = splitSelfPacedAndBatchPayments([
    { batch_id: null, status: 'pending_review' },
    { batch_id: 'b-1', status: 'pending_review' },
    { batch_id: undefined, status: 'approved' },
    { batch_id: 'b-2', status: 'approved' },
  ]);
  assert.equal(res.selfPaced.length, 2);
  assert.equal(res.batch.length, 2);
});

test('formatBatchDateTime formats UTC timestamps in the specified batch timezone', () => {
  const formatted = formatBatchDateTime('2026-06-01T04:30:00Z', 'Asia/Kolkata', 'en-IN');
  assert.ok(formatted.includes('10:00') || formatted.includes('10:00 am') || formatted.includes('Jun'));
});

test('computeOutboxNextRetryMinutes caps exponential backoff at 60 minutes and warns near Gmail quota', () => {
  assert.equal(computeOutboxNextRetryMinutes(1), 2);
  assert.equal(computeOutboxNextRetryMinutes(2), 4);
  assert.equal(computeOutboxNextRetryMinutes(3), 8);
  assert.equal(computeOutboxNextRetryMinutes(4), 16);
  assert.equal(computeOutboxNextRetryMinutes(5), 32);
  assert.equal(computeOutboxNextRetryMinutes(6), 60);
  assert.equal(computeOutboxNextRetryMinutes(99), 60);

  assert.equal(isGmailDailyLimitWarning(150), false);
  assert.equal(isGmailDailyLimitWarning(400), true);
  assert.equal(isGmailDailyLimitWarning(500), true);
});

test('Part 1B migrations, pg_cron jobs, outbox edge function, and setup docs define required primitives', () => {
  const root = path.resolve('.');
  const m42 = fs.readFileSync(
    path.join(root, 'supabase/migrations/20240101000042_batch_learning_part1b_rls_and_outbox.sql'),
    'utf8'
  );
  const m43 = fs.readFileSync(
    path.join(root, 'supabase/migrations/20240101000043_batch_learning_part1b_pg_cron.sql'),
    'utf8'
  );
  const edgeFn = fs.readFileSync(
    path.join(root, 'supabase/functions/batch-send-emails/index.ts'),
    'utf8'
  );
  const setupDoc = fs.readFileSync(
    path.join(root, 'docs/BATCH_SCHEDULER_SETUP.md'),
    'utf8'
  );

  // Migration 000042 assertions
  assert.ok(m42.includes('CREATE TABLE IF NOT EXISTS public.batch_scheduler_runs'));
  assert.ok(m42.includes('CREATE OR REPLACE VIEW public.scheduler_runs'));
  assert.ok(m42.includes('CREATE TABLE IF NOT EXISTS public.batch_email_outbox'));
  assert.ok(m42.includes('FOR UPDATE OF o SKIP LOCKED'));
  assert.ok(m42.includes('AS RESTRICTIVE FOR SELECT'));
  assert.ok(m42.includes('AS RESTRICTIVE FOR INSERT'));

  // Migration 000043 assertions
  assert.ok(m43.includes('CREATE EXTENSION IF NOT EXISTS pg_cron'));
  assert.ok(m43.includes('batch_cron_minute_tick'));
  assert.ok(m43.includes('batch_cron_close_items_tick'));
  assert.ok(m43.includes('batch_cron_nightly_reconcile'));
  assert.ok(m43.includes('batch_cron_dispatch_emails'));

  // Edge Function & docs assertions
  assert.ok(edgeFn.includes("Deno.env.get('GMAIL_USER')"));
  assert.ok(edgeFn.includes("Deno.env.get('GMAIL_APP_PASSWORD')"));
  assert.ok(edgeFn.includes("claim_batch_email_outbox"));
  assert.ok(edgeFn.includes("complete_batch_email_outbox"));
  assert.ok(edgeFn.includes('port: 465'));
  assert.ok(setupDoc.includes('Vercel Hobby'));
  assert.ok(setupDoc.includes('500'));
});

test('Server clock offset protects lock/unlock UI and countdowns when device clock is wrong', () => {
  // True server time is 2026-06-01T10:00:00Z, but student device clock is 3 hours ahead (13:00:00Z)
  const serverIso = '2026-06-01T10:00:00Z';
  const skewedBefore = new Date('2026-06-01T13:00:00Z').getTime();
  const skewedAfter = new Date('2026-06-01T13:00:00.200Z').getTime();

  const offsetMs = computeServerClockOffsetMs(serverIso, skewedBefore, skewedAfter);
  assert.ok(offsetMs < -10_000_000);

  const correctedNowMs = getAdjustedServerNowMs(offsetMs, skewedAfter);
  assert.ok(Math.abs(correctedNowMs - new Date(serverIso).getTime()) < 500);

  // Live class at 10:15 UTC (unlocks at 10:05 UTC): with wrong 13:00 device clock it would look open,
  // but with server-adjusted clock (10:00 UTC) it stays locked for 5m!
  const lockState = evaluateBatchItemLockState(
    { kind: 'live_class', opens_at: '2026-06-01T10:15:00Z', closes_at: '2026-06-01T11:15:00Z' },
    correctedNowMs
  );
  assert.equal(lockState.state, 'locked');

  // At 10:06 UTC (9 minutes before opens_at), live class unlocks (10m gate)
  const tenOhSixMs = new Date('2026-06-01T10:06:00Z').getTime();
  assert.equal(
    evaluateBatchItemLockState(
      { kind: 'live_class', opens_at: '2026-06-01T10:15:00Z', closes_at: '2026-06-01T11:15:00Z' },
      tenOhSixMs
    ).state,
    'open'
  );
});

test('formatCountdownDuration, getBatchCatalogCardState, and formatOpensAtBadge behave cleanly', () => {
  const nowMs = new Date('2026-06-01T10:00:00Z').getTime();
  const hold = formatCountdownDuration('2026-06-03T09:59:30Z', nowMs);
  assert.equal(hold.expired, false);
  assert.equal(hold.label, '1d 23h 59m');

  const startsSoon = getBatchCatalogCardState(
    {
      status: 'open',
      seats_total: 40,
      enrollment_opens_at: '2026-05-01T00:00:00Z',
      enrollment_closes_at: '2026-06-10T00:00:00Z',
      starts_on: '2026-06-10T10:00:00Z',
      ends_on: '2026-07-10T10:00:00Z',
    },
    12,
    nowMs
  );
  assert.equal(startsSoon.chipType, 'starts_in');
  assert.equal(startsSoon.seatsLeft, 28);
  assert.equal(startsSoon.startsInDays, 9);

  const badgeText = formatOpensAtBadge('2026-01-13T12:30:00Z', 'Asia/Kolkata', 'en-IN');
  assert.ok(badgeText.includes('13') && badgeText.includes('Jan'));

  const root = path.resolve('.');
  const m44 = fs.readFileSync(
    path.join(root, 'supabase/migrations/20240101000044_batch_learning_part2_student_rpcs.sql'),
    'utf8'
  );
  assert.ok(m44.includes('get_public_batches_catalog'));
  assert.ok(m44.includes('get_batch_detail_for_student'));
  assert.ok(m44.includes('get_student_batch_home'));
  assert.ok(m44.includes("'batches.manage'"));
});

test('validateBatchPublishConfig enforces seats, timeline order, scheduled item, achievable pass mark, and paid details', () => {
  const now = new Date('2026-06-01T08:00:00Z');
  const validInput = {
    batchName: 'June Cohort',
    seatsTotal: 40,
    enrollmentOpensAt: '2026-06-02T09:00:00Z',
    enrollmentClosesAt: '2026-06-10T18:00:00Z',
    startsOn: '2026-06-11T10:00:00Z',
    endsOn: '2026-07-11T18:00:00Z',
    mode: 'online' as const,
    meetingLink: 'https://meet.google.com/tnv-test-room',
    isPaid: true,
    price: 1500,
    hasPaymentDetails: true,
    passCredits: 25,
    scheduledItems: [{ credits_max: 2 }, { credits_max: 5 }, { credits_max: 20 }],
    now,
  };

  assert.equal(validateBatchPublishConfig(validInput).valid, true);

  const invalidPass = validateBatchPublishConfig({ ...validInput, passCredits: 30 });
  assert.equal(invalidPass.valid, false);
  assert.ok(invalidPass.errors.some((e) => e.includes('cannot exceed total scheduled credits')));

  const invalidPaid = validateBatchPublishConfig({ ...validInput, hasPaymentDetails: false });
  assert.equal(invalidPaid.valid, false);
  assert.ok(invalidPaid.errors.some((e) => e.includes('UPI')));

  const invalidPast = validateBatchPublishConfig({
    ...validInput,
    enrollmentOpensAt: '2026-05-01T09:00:00Z',
  });
  assert.equal(invalidPast.valid, false);
  assert.ok(invalidPast.errors.some((e) => e.includes('past')));

  const noItems = validateBatchPublishConfig({ ...validInput, scheduledItems: [] });
  assert.equal(noItems.valid, false);
});

test('generateDefaultBatchScheduleItems and exportBatchApplicantsCsv produce clean outputs', () => {
  const items = generateDefaultBatchScheduleItems({
    startsOnIso: '2026-06-01T09:00:00Z',
    endsOnIso: '2026-06-15T18:00:00Z',
    classDays: ['Mon', 'Wed', 'Fri'],
    startTime24: '18:00',
    endTime24: '19:30',
    liveCreditsEach: 2,
    assignmentCreditsEach: 5,
    examCredits: 20,
  });
  assert.ok(items.some((i) => i.kind === 'live_class' && i.credits_max === 2));
  assert.ok(items.some((i) => i.kind === 'assignment' && i.credits_max === 5));
  assert.ok(items.some((i) => i.kind === 'exam' && i.is_mandatory && i.credits_max === 20));

  const csv = exportBatchApplicantsCsv([
    {
      status: 'cancelled',
      waitlist_position: null,
      refund_followup_needed: true,
      student: { full_name: 'Arun, "S"', email: 'arun@example.com' },
      payment: { status: 'approved', amount: 1500, reference_code: 'TNV-1234567' },
    },
  ]);
  assert.ok(csv.includes('Student Name'));
  assert.ok(csv.includes('"Arun, ""S"""'));
  assert.ok(csv.includes('"YES"'));

  const root = path.resolve('.');
  const m45 = fs.readFileSync(
    path.join(root, 'supabase/migrations/20240101000045_batch_learning_part3_admin_management.sql'),
    'utf8'
  );
  assert.ok(m45.includes('_log_batch_activity'));
  assert.ok(m45.includes('INSERT INTO public.activity_logs'));
  assert.ok(m45.includes('BATCH_HAS_ENROLLMENTS'));
  assert.ok(m45.includes('SEATS_BELOW_CONFIRMED'));
  assert.ok(m45.includes('CAPACITY_EXCEEDED_CONFIRM_OVERRIDE'));
  assert.ok(m45.includes("'archived'"));
});

test('buildBatchIcsString emits stable UID, SEQUENCE, VALARM (-PT10M), and round-trips via parseIcsEvents', () => {
  const ics = buildBatchIcsString({
    batchId: 'batch-123',
    batchName: 'Cohort A',
    courseTitle: 'Cloud Architecture',
    timezone: 'Asia/Kolkata',
    mode: 'online',
    feedVersion: 3,
    items: [
      {
        id: 'item-1',
        kind: 'live_class',
        title: 'Kubernetes Basics',
        opens_at: '2027-06-10T12:30:00Z',
        closes_at: '2027-06-10T14:00:00Z',
        feed_sequence: 2,
      },
    ],
  });

  assert.ok(ics.includes('UID:batch-item-item-1@tnvworkshop'));
  assert.ok(ics.includes('SEQUENCE:2'));
  assert.ok(ics.includes('TRIGGER:-PT10M'));
  assert.ok(ics.includes('X-WR-TIMEZONE:Asia/Kolkata'));
  assert.ok(ics.includes('X-TNV-FEED-VERSION:3'));

  const parsed = parseIcsEvents(ics);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].kind, 'live_class');
  assert.ok(parsed[0].title.includes('Kubernetes Basics'));
  assert.equal(parsed[0].opensAtIso, '2027-06-10T12:30:00.000Z');
});

test('generateBatchWizardSchedulePreview dedupes against existing items and CSV template validates cleanly', () => {
  const preview = generateBatchWizardSchedulePreview({
    startsOnIso: '2027-06-01T04:00:00Z',
    weeksCount: 2,
    classDays: ['Tue', 'Thu'],
    classStartTime24: '18:00',
    liveDurationMinutes: 90,
    modules: [{ id: 'm1', title: 'Module 1', sessions: [{ id: 's1', title: 'Intro' }] }],
    lessonReleaseEveryDays: 7,
    lessonReleaseTime24: '09:00',
    liveCredits: 2,
    assignmentAfterModule: true,
    assignmentDueDays: 5,
    assignmentCredits: 5,
    finalExamOpensIso: '2027-06-20T12:00:00Z',
    finalExamCredits: 20,
    existingItems: [],
  });
  assert.ok(preview.some((r) => r.kind === 'lesson' && r.ref_id === 's1'));
  assert.ok(preview.some((r) => r.kind === 'assignment'));
  assert.ok(preview.some((r) => r.kind === 'exam' && r.is_mandatory));

  const template = buildBatchCalendarCSVTemplate();
  const rows = template.split(/\r?\n/).map((line) => line.split(','));
  const parsedOk = validateParsedScheduleMatrix(rows, {
    modules: [{ id: 'm1', title: 'Module 1', sessions: [{ id: 's1', title: 'Intro' }] }],
    now: new Date('2026-01-01T00:00:00Z'),
  });
  assert.equal(parsedOk.errors.length, 0);
  assert.equal(parsedOk.validRows.length, 3);

  const parsedBad = validateParsedScheduleMatrix(
    [
      ['date', 'start_time', 'end_time', 'type', 'title', 'credits', 'mandatory', 'meeting_link', 'module'],
      ['2027-07-01', '18:00', '17:00', 'live_class', 'Inverted', '2', 'no', '', ''],
      ['2027-07-01', '09:00', '', 'lesson', 'Unknown Mod', '0', 'no', '', 'NoSuchModule'],
    ],
    { modules: [{ id: 'm1', title: 'Module 1' }], now: new Date('2026-01-01T00:00:00Z') }
  );
  assert.equal(parsedBad.errors.length, 2);
  assert.equal(parsedBad.validRows.length, 0);

  const root = path.resolve('.');
  const m46 = fs.readFileSync(
    path.join(root, 'supabase/migrations/20240101000046_batch_learning_part4_schedule_and_calendar.sql'),
    'utf8'
  );
  assert.ok(m46.includes('reminder_10m'));
  assert.ok(m46.includes('seat_hold_6h'));
  assert.ok(m46.includes('admin_run_scheduler_now'));
  assert.ok(m46.includes('stale_alert'));
  assert.ok(m46.includes('batch_manage_calendar_token'));
});

test('Phase 5 credit math: live attendance, excused exclusion, late assignment penalty, exam credits, and advisor status', () => {
  assert.deepEqual(
    computeLiveAttendanceCredits({ creditsMax: 2, attendanceStatus: 'present' }),
    { awarded: 2, excludedFromMax: false, detail: 'Present (100%)' }
  );
  assert.deepEqual(
    computeLiveAttendanceCredits({ creditsMax: 2, attendanceStatus: 'late' }),
    { awarded: 1, excludedFromMax: false, detail: 'Late join (50%)' }
  );
  assert.deepEqual(
    computeLiveAttendanceCredits({ creditsMax: 2, attendanceStatus: 'excused' }),
    { awarded: 0, excludedFromMax: true, detail: 'Excused (excluded from max)' }
  );
  assert.deepEqual(
    computeLiveAttendanceCredits({
      creditsMax: 2,
      attendanceStatus: 'absent',
      watchedRecordingWithinWindow: true,
      recordingPartialCreditEnabled: true,
      recordingPartialCreditPercent: 25,
    }),
    { awarded: 0.5, excludedFromMax: false, detail: 'Watched recording (25%)' }
  );

  const lateAsg = computeAssignmentCredits({
    creditsMax: 5,
    marksObtained: 80,
    maxMarks: 100,
    daysLate: 2,
    latePenaltyPercentPerDay: 20,
    lateCutoffDays: 3,
  });
  assert.equal(lateAsg.awarded, 2.4);
  assert.equal(lateAsg.detail, 'Late by 2 days, -40%');

  const closedAsg = computeAssignmentCredits({
    creditsMax: 5,
    marksObtained: 100,
    maxMarks: 100,
    daysLate: 4,
    latePenaltyPercentPerDay: 20,
    lateCutoffDays: 3,
  });
  assert.equal(closedAsg.awarded, 0);

  assert.equal(computeExamCredits({ creditsMax: 20, score: 40, totalMarks: 50 }), 16);

  assert.equal(
    evaluateBatchPassStatusAdvisor({ earnedCredits: 60, passCredits: 60, remainingEarnable: 10 }),
    'passed'
  );
  assert.equal(
    evaluateBatchPassStatusAdvisor({ earnedCredits: 40, passCredits: 60, remainingEarnable: 35 }),
    'on_track'
  );
  assert.equal(
    evaluateBatchPassStatusAdvisor({ earnedCredits: 40, passCredits: 60, remainingEarnable: 22 }),
    'at_risk'
  );
  assert.equal(
    evaluateBatchPassStatusAdvisor({ earnedCredits: 25, passCredits: 60, remainingEarnable: 20 }),
    'cannot_pass'
  );

  const csv = exportBatchCreditsCsv(
    [{ full_name: 'Deepika R', email: 'd@tnv.local', earned_credits: 62, effective_max: 100, remaining_earnable: 10, eligible: true }],
    60
  );
  assert.ok(csv.includes('"Deepika R"') && csv.includes('"passed"'));

  const root = path.resolve('.');
  const m47 = fs.readFileSync(
    path.join(root, 'supabase/migrations/20240101000047_batch_learning_part5_credits_engine.sql'),
    'utf8'
  );
  assert.ok(m47.includes('recalculate_batch_credits'));
  assert.ok(m47.includes('trg_attendance_recalc_batch_credits'));
  assert.ok(m47.includes('trg_asg_sub_recalc_batch_credits'));
  assert.ok(m47.includes('trg_exam_attempt_recalc_batch_credits'));
  assert.ok(m47.includes('admin_override_batch_credit'));
  assert.ok(m47.includes('admin_update_batch_credit_rules'));
});

test('Phase 6: batch reports builders, batch certificate metadata & migration 000048 invariants', () => {
  const sampleReport = {
    batch: {
      id: 'b-1',
      course_id: 'c-1',
      name: 'Jan 2027 Evening Cohort',
      status: 'completed' as const,
      seats_total: 40,
      enrollment_opens_at: '2027-01-01T00:00:00Z',
      enrollment_closes_at: '2027-01-10T00:00:00Z',
      starts_on: '2027-01-13T12:30:00Z',
      ends_on: '2027-02-20T12:30:00Z',
      timezone: 'Asia/Kolkata',
      mode: 'online' as const,
      is_paid: true,
      price: 1500,
      waitlist_enabled: true,
      seat_hold_hours: 48,
      requires_approval: false,
      late_after_minutes: 10,
      late_penalty_percent_per_day: 20,
      late_cutoff_days: 3,
      pass_credits: 60,
      created_at: '2027-01-01T00:00:00Z',
    },
    course: { id: 'c-1', title: 'Full-Stack Web Engineering' },
    seat_summary: {
      batch_id: 'b-1',
      seats_total: 40,
      seats_used: 38,
      seats_available: 2,
      waitlisted_count: 1,
    },
    live_classes: [
      {
        batch_item_id: 'bi-1',
        live_session_id: 'ls-1',
        title: 'Orientation Live',
        opens_at: '2027-01-13T12:30:00Z',
      },
    ],
    attendance_rows: [
      {
        live_session_id: 'ls-1',
        class_title: 'Orientation Live',
        opens_at: '2027-01-13T12:30:00Z',
        student_id: 's-1',
        student_name: 'Deepika R',
        email: 'd@tnv.local',
        status: 'present',
      },
    ],
    credit_rows: [
      {
        student_id: 's-1',
        student_name: 'Deepika R',
        email: 'd@tnv.local',
        enrollment_status: 'completed',
        earned_credits: 72,
        effective_max: 100,
        pass_credits: 60,
        attendance_percent: 100,
        mandatory_unmet_count: 0,
        passed: true,
      },
    ],
    payment_rows: [
      {
        payment_id: 'p-1',
        student_id: 's-1',
        student_name: 'Deepika R',
        email: 'd@tnv.local',
        enrollment_status: 'cancelled',
        payment_status: 'approved',
        refund_status: 'refund_due' as const,
        reference_code: 'TNV-ABC1234',
        utr: '123456789012',
        expected_amount_inr: 1500,
        received_amount_inr: 1500,
        created_at: '2027-01-05T10:00:00Z',
      },
    ],
    waitlist_rows: [
      {
        position: 1,
        student_id: 's-2',
        student_name: 'Arjun K',
        email: 'arjun@tnv.local',
        joined_waitlist_at: '2027-01-09T10:00:00Z',
        status: 'waitlisted',
      },
    ],
    schedule_rows: [
      {
        sort_order: 1,
        kind: 'live_class' as const,
        title: 'Orientation Live',
        opens_at: '2027-01-13T12:30:00Z',
        closes_at: '2027-01-13T14:00:00Z',
        credits_max: 2,
        is_mandatory: true,
        meeting_link: 'https://meet.google.com/abc-defg-hij',
      },
    ],
  };

  for (const kind of [
    'attendance_per_class',
    'credits_per_batch',
    'seats_and_payments',
    'waitlist',
    'schedule_export',
  ] as const) {
    const built = buildBatchReportRows(kind, sampleReport);
    const csv = buildCsvContentFromReport(built);
    assert.ok(built.headers.length >= 6);
    assert.ok(built.rows.length >= 1);
    assert.ok(csv.includes(built.headers[0]));
  }

  const dateRange = formatBatchCertificateDateRange(
    '2027-01-13T12:30:00Z',
    '2027-02-20T12:30:00Z',
    'Asia/Kolkata'
  );
  assert.ok(dateRange.includes('2027'));

  const certData = buildCertificateDataFromRecord(
    {
      id: 'cert-b1',
      certificate_number: 'TNV-2027-B100001',
      student_id: 's-1',
      course_id: 'c-1',
      batch_id: 'b-1',
      issue_date: '2027-02-21',
      completion_date: '2027-02-20',
      status: 'issued',
      overall_score: 72,
      grade: 'B+',
      created_at: '2027-02-21T00:00:00Z',
      student: { full_name: 'Deepika R', college_name: 'PSG Tech', department: 'CSE' } as any,
      course: { id: 'c-1', title: 'Full-Stack Web Engineering' } as any,
      batch: sampleReport.batch,
      credits_earned: 72,
    },
    { includeCreditsScore: true }
  );
  assert.equal(certData.batchName, 'Jan 2027 Evening Cohort');
  assert.ok(certData.creditsScore?.includes('72'));

  const pdfDoc = generateCertificatePDF(certData);
  assert.ok(pdfDoc.output('arraybuffer').byteLength > 1000);

  const root = path.resolve('.');
  const m48 = fs.readFileSync(
    path.join(
      root,
      'supabase/migrations/20240101000048_batch_learning_part6_finalize_certs_reports_leaderboard_refunds.sql'
    ),
    'utf8'
  );
  assert.ok(m48.includes('admin_preview_finalize_batch'));
  assert.ok(m48.includes('admin_confirm_finalize_batch'));
  assert.ok(m48.includes('admin_reopen_batch_results'));
  assert.ok(m48.includes('is_batch_certificate_eligible'));
  assert.ok(m48.includes('verify_certificate_public'));
  assert.ok(m48.includes('batch_leaderboard'));
  assert.ok(m48.includes('leaderboard_hide_names'));
  assert.ok(m48.includes('admin_get_batch_report_data'));
  assert.ok(m48.includes("'refund_due'"));
  assert.ok(m48.includes('admin_mark_payment_refunded'));

  // Partial draft timeline normalization guarantees enrollment_opens_at <= enrollment_closes_at <= starts_on < ends_on
  const partialDraft = normalizeBatchTimelineForDraft({
    startsOn: '2027-01-03T18:00:00Z',
    now: new Date('2027-01-02T10:00:00Z'),
  });
  assert.ok(Date.parse(partialDraft.enrollmentOpensAt) <= Date.parse(partialDraft.enrollmentClosesAt));
  assert.ok(Date.parse(partialDraft.enrollmentClosesAt) <= Date.parse(partialDraft.startsOn));
  assert.ok(Date.parse(partialDraft.startsOn) < Date.parse(partialDraft.endsOn));

  const reversedDraft = normalizeBatchTimelineForDraft({
    enrollmentOpensAt: '2027-01-10T09:00:00Z',
    enrollmentClosesAt: '2027-01-10T23:59:00Z',
    startsOn: '2027-01-10T18:00:00Z',
    endsOn: '2027-01-09T20:00:00Z',
  });
  assert.ok(Date.parse(reversedDraft.enrollmentOpensAt) <= Date.parse(reversedDraft.enrollmentClosesAt));
  assert.ok(Date.parse(reversedDraft.enrollmentClosesAt) <= Date.parse(reversedDraft.startsOn));
  assert.ok(Date.parse(reversedDraft.startsOn) < Date.parse(reversedDraft.endsOn));
});
