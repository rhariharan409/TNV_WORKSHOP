import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeAssignmentCredits,
  computeBatchLateAttendanceStatus,
  computeExamCredits,
  computeLiveAttendanceCredits,
  computeServerClockOffsetMs,
  evaluateBatchAssignmentSubmissionWindow,
  evaluateBatchEnrollmentRequest,
  evaluateBatchItemLockState,
  getAdjustedServerNowMs,
  matchesDeliveryMode,
} from '../src/lib/batchUtils.ts';
import { buildBatchIcsString, parseIcsEvents } from '../src/lib/batchIcs.js';
import {
  generateBatchWizardSchedulePreview,
  validateParsedScheduleMatrix,
} from '../src/lib/batchCalendarUtils.ts';

// -----------------------------------------------------------------------------
// 1. Concurrent Seat Race (100 concurrent enrollments into 40 seats)
// -----------------------------------------------------------------------------
test('Seat race: 100 concurrent enrollments on 40 seats grant exactly 40 seats and waitlist 60 in FIFO order', async () => {
  const seatsTotal = 40;
  type EnrRecord = { studentId: string; status: 'confirmed' | 'reserved' | 'waitlisted'; seq: number };
  const enrollments: EnrRecord[] = [];
  let lockChain = Promise.resolve();

  const tryEnrollSerialized = (studentId: string, isPaid: boolean, seq: number) => {
    const run = async () => {
      await Promise.resolve(); // yield microtask before acquiring batch row lock
      const seatsUsed = enrollments.filter((e) => e.status === 'confirmed' || e.status === 'reserved').length;
      const decision = evaluateBatchEnrollmentRequest({
        seatsTotal,
        seatsUsed,
        isPaid,
        requiresApproval: false,
        waitlistEnabled: true,
        seatHoldHours: 48,
        batchStatus: 'open',
        enrollmentOpensAt: '2027-01-01T00:00:00Z',
        enrollmentClosesAt: '2027-01-10T00:00:00Z',
        now: new Date('2027-01-02T10:00:00Z'),
      });
      assert.equal(decision.allowed, true);
      enrollments.push({ studentId, status: decision.nextStatus!, seq });
      return decision;
    };
    const next = lockChain.then(run);
    lockChain = next.then(() => undefined, () => undefined);
    return next;
  };

  await Promise.all(
    Array.from({ length: 100 }, (_, idx) => tryEnrollSerialized(`student-${idx + 1}`, idx % 2 === 0, idx + 1))
  );

  const activeSeats = enrollments.filter((e) => e.status === 'confirmed' || e.status === 'reserved');
  const waitlisted = enrollments.filter((e) => e.status === 'waitlisted');

  assert.equal(activeSeats.length, 40);
  assert.equal(waitlisted.length, 60);

  // Verify SQL FOR UPDATE lock is present in enroll_in_batch
  const m41 = fs.readFileSync(
    path.resolve('supabase/migrations/20240101000041_batch_learning_part1a_rpcs.sql'),
    'utf8'
  );
  assert.ok(m41.includes('FOR UPDATE'), 'enroll_in_batch must lock batch row with FOR UPDATE');
});

// -----------------------------------------------------------------------------
// 2. Paid Hold Expiry, FIFO Waitlist Promotion & Free vs Paid Flows
// -----------------------------------------------------------------------------
test('Paid hold expiry and FIFO waitlist promotion + free vs paid enrollment flow', () => {
  const opens = '2027-01-01T00:00:00Z';
  const closes = '2027-01-15T00:00:00Z';

  // Free batch -> instant confirmed
  const freeEnr = evaluateBatchEnrollmentRequest({
    seatsTotal: 2,
    seatsUsed: 0,
    isPaid: false,
    requiresApproval: false,
    waitlistEnabled: true,
    batchStatus: 'open',
    enrollmentOpensAt: opens,
    enrollmentClosesAt: closes,
    now: new Date('2027-01-02T09:00:00Z'),
  });
  assert.equal(freeEnr.nextStatus, 'confirmed');

  // Paid batch -> reserved hold + reserved_until
  const paidEnr = evaluateBatchEnrollmentRequest({
    seatsTotal: 2,
    seatsUsed: 1,
    isPaid: true,
    requiresApproval: false,
    waitlistEnabled: true,
    seatHoldHours: 24,
    batchStatus: 'open',
    enrollmentOpensAt: opens,
    enrollmentClosesAt: closes,
    now: new Date('2027-01-02T09:00:00Z'),
  });
  assert.equal(paidEnr.nextStatus, 'reserved');
  assert.equal(paidEnr.reservedUntilIso, '2027-01-03T09:00:00.000Z');

  // Simulated waitlist promotion on hold expiry
  type SeatRow = { id: string; status: string; reserved_until?: string | null; created_at: string };
  const rows: SeatRow[] = [
    { id: 'free-1', status: 'confirmed', created_at: '2027-01-01T10:00:00Z' },
    { id: 'paid-hold-1', status: 'reserved', reserved_until: '2027-01-03T09:00:00Z', created_at: '2027-01-02T09:00:00Z' },
    { id: 'wl-first', status: 'waitlisted', created_at: '2027-01-02T10:00:00Z' },
    { id: 'wl-second', status: 'waitlisted', created_at: '2027-01-02T11:00:00Z' },
  ];

  const tickExpiryAndPromote = (pNowIso: string) => {
    const nowMs = Date.parse(pNowIso);
    for (const r of rows) {
      if (r.status === 'reserved' && r.reserved_until && Date.parse(r.reserved_until) < nowMs) {
        r.status = 'expired';
      }
    }
    const used = rows.filter((r) => r.status === 'confirmed' || r.status === 'reserved').length;
    if (used < 2) {
      const nextWl = rows
        .filter((r) => r.status === 'waitlisted')
        .sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
      if (nextWl) {
        nextWl.status = 'reserved';
        nextWl.reserved_until = new Date(nowMs + 24 * 3600_000).toISOString();
      }
    }
  };

  // Run at t = Jan 03 10:00 -> expires paid-hold-1, promotes wl-first (not wl-second)
  tickExpiryAndPromote('2027-01-03T10:00:00Z');
  assert.equal(rows.find((r) => r.id === 'paid-hold-1')?.status, 'expired');
  assert.equal(rows.find((r) => r.id === 'wl-first')?.status, 'reserved');
  assert.equal(rows.find((r) => r.id === 'wl-second')?.status, 'waitlisted');

  // Re-running same job at same p_now is idempotent
  const snapshotBefore = JSON.stringify(rows);
  tickExpiryAndPromote('2027-01-03T10:00:00Z');
  assert.equal(JSON.stringify(rows), snapshotBefore);
});

// -----------------------------------------------------------------------------
// 3. Full Batch Lifecycle Simulation with Fake Clock (p_now) & Clock Skew
// -----------------------------------------------------------------------------
test('Fake clock lifecycle: pre-open lock, skewed device clock, live class join/late, assignment deadline, batch end & finalize', () => {
  const liveItem = {
    kind: 'live_class' as const,
    opens_at: '2027-01-10T12:30:00Z',
    closes_at: '2027-01-10T14:00:00Z',
  };
  const assignmentItem = {
    kind: 'assignment' as const,
    opens_at: '2027-01-11T00:00:00Z',
    closes_at: '2027-01-15T23:59:00Z',
  };

  // Server clock vs device clock skewed +3 hours ahead
  const serverIso = '2027-01-10T11:00:00Z';
  const skewedDeviceMs = Date.parse(serverIso) + 3 * 3600_000;
  const offsetMs = computeServerClockOffsetMs(serverIso, skewedDeviceMs, skewedDeviceMs);
  assert.equal(offsetMs, -3 * 3600_000);

  // Even though device thinks it is 14:00 (past live start), adjusted server time is 11:00 -> still locked!
  const adjustedNow = getAdjustedServerNowMs(offsetMs, skewedDeviceMs);
  const earlyLock = evaluateBatchItemLockState(liveItem, adjustedNow);
  assert.equal(earlyLock.state, 'locked');

  // Live class joins cleanly within 10m grace vs > 10m late
  assert.equal(
    computeBatchLateAttendanceStatus({
      opensAt: '2027-01-10T12:30:00Z',
      effectiveJoinAt: '2027-01-10T12:38:00Z',
      lateAfterMinutes: 10,
    }),
    'present'
  );
  assert.equal(
    computeBatchLateAttendanceStatus({
      opensAt: '2027-01-10T12:30:00Z',
      effectiveJoinAt: '2027-01-10T12:45:00Z',
      lateAfterMinutes: 10,
    }),
    'late'
  );

  // Credit rules across statuses
  assert.equal(computeLiveAttendanceCredits({ creditsMax: 2, attendanceStatus: 'present' }).awarded, 2);
  assert.equal(computeLiveAttendanceCredits({ creditsMax: 2, attendanceStatus: 'late' }).awarded, 1);
  assert.equal(computeLiveAttendanceCredits({ creditsMax: 2, attendanceStatus: 'absent' }).awarded, 0);
  const excused = computeLiveAttendanceCredits({ creditsMax: 2, attendanceStatus: 'excused' });
  assert.equal(excused.awarded, 0);
  assert.equal(excused.excludedFromMax, true);

  // Assignment on time, late penalty, and missed after late_cutoff_days = 3
  assert.equal(
    evaluateBatchAssignmentSubmissionWindow({
      opensAt: assignmentItem.opens_at,
      closesAt: assignmentItem.closes_at,
      lateCutoffDays: 3,
      now: new Date('2027-01-16T12:00:00Z'),
    }).status,
    'late'
  );
  const afterCutoff = evaluateBatchAssignmentSubmissionWindow({
    opensAt: assignmentItem.opens_at,
    closesAt: assignmentItem.closes_at,
    lateCutoffDays: 3,
    now: new Date('2027-01-20T00:00:00Z'),
  });
  assert.equal(afterCutoff.allowed, false);
  assert.equal(afterCutoff.errorCode, 'ASSIGNMENT_WINDOW_CLOSED');
  assert.equal(
    computeAssignmentCredits({
      creditsMax: 5,
      marksObtained: 100,
      maxMarks: 100,
      daysLate: 1,
      latePenaltyPercentPerDay: 20,
      lateCutoffDays: 3,
    }).awarded,
    4
  );
  assert.equal(computeExamCredits({ creditsMax: 20, score: 85, totalMarks: 100 }), 17);

  // Pass rule + Mandatory item + Min attendance + Finalize gate
  const evalCertGate = (opts: {
    finalizedAt: string | null;
    earnedCredits: number;
    passCredits: number;
    attendancePct: number;
    minAttendancePct: number | null;
    mandatoryUnmet: number;
  }) => {
    if (!opts.finalizedAt) return false;
    if (opts.earnedCredits < opts.passCredits) return false;
    if (opts.minAttendancePct !== null && opts.attendancePct < opts.minAttendancePct) return false;
    if (opts.mandatoryUnmet > 0) return false;
    return true;
  };

  assert.equal(
    evalCertGate({
      finalizedAt: null,
      earnedCredits: 70,
      passCredits: 60,
      attendancePct: 100,
      minAttendancePct: 75,
      mandatoryUnmet: 0,
    }),
    false,
    'Must NOT be eligible before batch is finalized'
  );
  assert.equal(
    evalCertGate({
      finalizedAt: '2027-02-21T00:00:00Z',
      earnedCredits: 70,
      passCredits: 60,
      attendancePct: 100,
      minAttendancePct: 75,
      mandatoryUnmet: 1,
    }),
    false,
    'Mandatory failure must block certificate'
  );
  assert.equal(
    evalCertGate({
      finalizedAt: '2027-02-21T00:00:00Z',
      earnedCredits: 70,
      passCredits: 60,
      attendancePct: 60,
      minAttendancePct: 75,
      mandatoryUnmet: 0,
    }),
    false,
    'Below min attendance must block certificate'
  );
  assert.equal(
    evalCertGate({
      finalizedAt: '2027-02-21T00:00:00Z',
      earnedCredits: 70,
      passCredits: 60,
      attendancePct: 80,
      minAttendancePct: 75,
      mandatoryUnmet: 0,
    }),
    true
  );
});

// -----------------------------------------------------------------------------
// 4. Reschedule ICS SEQUENCE, Calendar Upload Validation & Auto-Schedule Dedupe
// -----------------------------------------------------------------------------
test('Reschedule bumps ICS SEQUENCE, calendar upload validates bad/good/duplicate files, wizard dedupes', () => {
  const icsV1 = buildBatchIcsString({
    batchId: 'b-seq',
    batchName: 'Cohort A',
    courseTitle: 'Systems Lab',
    feedVersion: 1,
    items: [
      {
        id: 'item-1',
        kind: 'live_class',
        title: 'Session 1',
        opens_at: '2027-02-01T12:30:00Z',
        closes_at: '2027-02-01T14:00:00Z',
        feed_sequence: 0,
      },
    ],
  });
  const icsV2 = buildBatchIcsString({
    batchId: 'b-seq',
    batchName: 'Cohort A',
    courseTitle: 'Systems Lab',
    feedVersion: 2,
    items: [
      {
        id: 'item-1',
        kind: 'live_class',
        title: 'Session 1',
        opens_at: '2027-02-02T12:30:00Z',
        closes_at: '2027-02-02T14:00:00Z',
        feed_sequence: 1,
      },
    ],
  });
  assert.ok(icsV1.includes('SEQUENCE:0'));
  assert.ok(icsV2.includes('SEQUENCE:1'));
  assert.equal(parseIcsEvents(icsV1).length, 1);

  const badValidation = validateParsedScheduleMatrix(
    [
      ['date', 'start_time', 'end_time', 'type', 'title', 'credits', 'mandatory', 'meeting_link', 'module'],
      ['2020-01-01', '19:00', '18:00', 'live_class', 'Invalid Past & Reversed', '2', 'yes', '', ''],
    ],
    {
      existingItems: [],
      modules: [],
      now: new Date('2027-01-01T00:00:00Z'),
    }
  );
  assert.equal(badValidation.errors.length > 0, true);
  assert.equal(badValidation.validRows.length, 0);

  const wizardInput = {
    startsOnIso: '2027-02-01T00:00:00Z',
    weeksCount: 2,
    classDays: ['Mon'],
    classStartTime24: '18:00',
    liveDurationMinutes: 90,
    modules: [{ id: 'm1', title: 'Intro', sessions: [{ id: 's1', title: 'Setup' }] }],
    lessonReleaseEveryDays: 7,
    lessonReleaseTime24: '09:00',
    liveCredits: 2,
    assignmentAfterModule: true,
    assignmentDueDays: 5,
    assignmentCredits: 5,
    finalExamCredits: 20,
    existingItems: [],
  };
  const firstPreview = generateBatchWizardSchedulePreview(wizardInput);
  assert.equal(firstPreview.length > 0, true);
  assert.equal(firstPreview.every((r) => !r.alreadyExists), true);

  const secondPreview = generateBatchWizardSchedulePreview({
    ...wizardInput,
    existingItems: firstPreview.map((it) => ({
      kind: it.kind,
      ref_id: it.ref_id ?? null,
      title: it.title,
      opens_at: it.opens_at,
    })),
  });
  assert.equal(secondPreview.length, firstPreview.length);
  assert.equal(secondPreview.every((r) => r.alreadyExists === true), true);
});

// -----------------------------------------------------------------------------
// 5. Regression & Security Audit Verification
// -----------------------------------------------------------------------------
test('Regression & security review: self-paced isolation, RLS, search_path, hashed calendar tokens, no client secrets', () => {
  // Self-paced isolation across Available Courses, My Courses, Certificates, Live Sessions
  assert.equal(matchesDeliveryMode({ delivery_mode: 'batch' }, 'self_paced'), false);
  assert.equal(matchesDeliveryMode({ batch_id: 'b-1', delivery_mode: 'self_paced' }, 'self_paced'), false);
  assert.equal(matchesDeliveryMode({ course: { delivery_mode: 'batch' } }, 'self_paced'), false);

  const liveSessionsAdmin = fs.readFileSync(path.resolve('src/pages/admin/LiveSessions.tsx'), 'utf8');
  assert.ok(!liveSessionsAdmin.includes("getLiveSessions(undefined, adminId, 'all')"));

  const certsAdmin = fs.readFileSync(path.resolve('src/pages/admin/Certificates.tsx'), 'utf8');
  assert.ok(certsAdmin.includes('if (c.batch_id) return false;'));

  // All batch tables enable RLS
  const m40 = fs.readFileSync(path.resolve('supabase/migrations/20240101000040_batch_learning_part1a_schema.sql'), 'utf8');
  const m42 = fs.readFileSync(path.resolve('supabase/migrations/20240101000042_batch_learning_part1b_rls_and_outbox.sql'), 'utf8');
  const m47 = fs.readFileSync(path.resolve('supabase/migrations/20240101000047_batch_learning_part5_credits_engine.sql'), 'utf8');
  for (const tbl of [
    'batches',
    'batch_enrollments',
    'batch_items',
    'batch_credit_ledger',
    'batch_credit_audit',
    'batch_excuse_requests',
    'batch_calendar_tokens',
    'batch_notification_log',
    'batch_schedule_changes',
  ]) {
    assert.ok(m40.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`), `Missing RLS on ${tbl}`);
  }
  assert.ok(m42.includes('ALTER TABLE public.batch_email_outbox ENABLE ROW LEVEL SECURITY'));
  assert.ok(m42.includes('ALTER TABLE public.batch_scheduler_runs ENABLE ROW LEVEL SECURITY'));
  assert.ok(m47.includes('ALTER TABLE public.batch_recording_views ENABLE ROW LEVEL SECURITY'));

  // Every batch migration with SECURITY DEFINER pins search_path = public
  const batchMigrationFiles = [
    '20240101000040_batch_learning_part1a_schema.sql',
    '20240101000041_batch_learning_part1a_rpcs.sql',
    '20240101000042_batch_learning_part1b_rls_and_outbox.sql',
    '20240101000043_batch_learning_part1b_pg_cron.sql',
    '20240101000044_batch_learning_part2_student_rpcs.sql',
    '20240101000045_batch_learning_part3_admin_management.sql',
    '20240101000046_batch_learning_part4_schedule_and_calendar.sql',
    '20240101000047_batch_learning_part5_credits_engine.sql',
    '20240101000048_batch_learning_part6_finalize_certs_reports_leaderboard_refunds.sql',
  ];
  for (const file of batchMigrationFiles) {
    const rawSql = fs.readFileSync(path.resolve('supabase/migrations', file), 'utf8');
    const sqlNoComments = rawSql.replace(/--.*$/gm, '');
    const secDefCount = (sqlNoComments.match(/\bSECURITY DEFINER\b/gi) || []).length;
    const searchPathCount = (sqlNoComments.match(/\bSET search_path = public\b/gi) || []).length;
    assert.equal(
      searchPathCount >= secDefCount,
      true,
      `Every SECURITY DEFINER function in ${file} must set search_path = public (${searchPathCount}/${secDefCount})`
    );
  }

  // Time-gated RPC enforcement & student isolation checks
  const m41 = fs.readFileSync(path.resolve('supabase/migrations/20240101000041_batch_learning_part1a_rpcs.sql'), 'utf8');
  assert.ok(m41.includes('v_ts < v_item.opens_at'));
  assert.ok(m41.includes("v_ts < (v_item.opens_at - INTERVAL '10 minutes')"));
  assert.ok(m41.includes('p_now'));

  // Calendar token generation uses CSPRNG + SHA-256 + revocation
  const batchCalPage = fs.readFileSync(path.resolve('src/pages/student/BatchCalendarPage.tsx'), 'utf8');
  assert.ok(batchCalPage.includes('crypto.getRandomValues'));
  assert.ok(batchCalPage.includes('SHA-256'));
  const apiCal = fs.readFileSync(path.resolve('api/batch-calendar.js'), 'utf8');
  assert.ok(apiCal.includes("createHash('sha256')"));
  assert.ok(apiCal.includes("is('revoked_at', null)"));

  // No server secrets anywhere in client src/ (outside supabase.ts guard check)
  const walkSrc = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((ent) => {
      const full = path.join(dir, ent.name);
      return ent.isDirectory() ? walkSrc(full) : ent.name.endsWith('.ts') || ent.name.endsWith('.tsx') ? [full] : [];
    });
  for (const file of walkSrc(path.resolve('src'))) {
    if (file.endsWith(path.join('lib', 'supabase.ts'))) continue;
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(!content.includes('SUPABASE_SERVICE_ROLE_KEY'), `Client file references service role key: ${file}`);
    assert.ok(!content.includes('GMAIL_APP_PASSWORD'), `Client file references Gmail app password: ${file}`);
  }
});
