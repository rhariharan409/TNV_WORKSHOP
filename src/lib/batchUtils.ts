import type { DeliveryMode, Payment } from '../types/database';

export function matchesDeliveryMode(
  item:
    | {
        delivery_mode?: DeliveryMode | null;
        batch_id?: string | null;
        course?: { delivery_mode?: DeliveryMode | null } | null;
      }
    | null
    | undefined,
  deliveryMode: DeliveryMode | 'all' = 'self_paced'
): boolean {
  if (!item) return false;
  if (deliveryMode === 'all') return true;
  if (deliveryMode === 'self_paced' && item.batch_id) return false;
  const resolvedMode: DeliveryMode =
    item.delivery_mode ||
    item.course?.delivery_mode ||
    (item.batch_id ? 'batch' : 'self_paced');
  return resolvedMode === deliveryMode;
}

export function formatBatchDateTime(
  isoString?: string | null,
  timezone = 'Asia/Kolkata',
  locale = 'en-IN'
): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone || 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export interface BatchSeatAllocationInput {
  seatsTotal: number;
  seatsUsed: number;
  isPaid: boolean;
  requiresApproval: boolean;
  waitlistEnabled: boolean;
  seatHoldHours?: number;
  batchStatus: string;
  enrollmentOpensAt: string;
  enrollmentClosesAt: string;
  existingStatus?: string | null;
  now?: Date;
}

export interface BatchSeatAllocationResult {
  allowed: boolean;
  code:
    | 'CONFIRMED'
    | 'RESERVED'
    | 'WAITLISTED'
    | 'ALREADY_ENROLLED'
    | 'BATCH_FULL'
    | 'WINDOW_CLOSED'
    | 'REMOVED';
  nextStatus?: 'confirmed' | 'reserved' | 'waitlisted';
  reservedUntilIso?: string | null;
}

export function evaluateBatchEnrollmentRequest(
  input: BatchSeatAllocationInput
): BatchSeatAllocationResult {
  const now = input.now ?? new Date();
  const opens = new Date(input.enrollmentOpensAt);
  const closes = new Date(input.enrollmentClosesAt);

  if (
    !['open', 'running'].includes(input.batchStatus) ||
    Number.isNaN(opens.getTime()) ||
    Number.isNaN(closes.getTime()) ||
    now < opens ||
    now > closes
  ) {
    return { allowed: false, code: 'WINDOW_CLOSED' };
  }

  if (input.existingStatus === 'removed') {
    return { allowed: false, code: 'REMOVED' };
  }

  if (
    input.existingStatus &&
    ['confirmed', 'reserved', 'waitlisted', 'completed'].includes(input.existingStatus)
  ) {
    return { allowed: false, code: 'ALREADY_ENROLLED' };
  }

  if (input.seatsUsed < input.seatsTotal) {
    if (input.isPaid || input.requiresApproval) {
      const holdHours = Math.max(1, Number(input.seatHoldHours ?? 48));
      const reservedUntil = new Date(now.getTime() + holdHours * 60 * 60 * 1000);
      return {
        allowed: true,
        code: 'RESERVED',
        nextStatus: 'reserved',
        reservedUntilIso: reservedUntil.toISOString(),
      };
    }
    return {
      allowed: true,
      code: 'CONFIRMED',
      nextStatus: 'confirmed',
      reservedUntilIso: null,
    };
  }

  if (input.waitlistEnabled) {
    return {
      allowed: true,
      code: 'WAITLISTED',
      nextStatus: 'waitlisted',
      reservedUntilIso: null,
    };
  }

  return { allowed: false, code: 'BATCH_FULL' };
}

export function computeBatchLateAttendanceStatus(params: {
  opensAt: string;
  effectiveJoinAt: string;
  lateAfterMinutes: number;
}): 'present' | 'late' {
  const opensMs = new Date(params.opensAt).getTime();
  const joinMs = new Date(params.effectiveJoinAt).getTime();
  const cutoffMs = opensMs + Math.max(0, params.lateAfterMinutes) * 60 * 1000;
  return joinMs > cutoffMs ? 'late' : 'present';
}

export function evaluateBatchAssignmentSubmissionWindow(params: {
  opensAt: string;
  closesAt?: string | null;
  lateCutoffDays?: number;
  now?: Date;
}): { allowed: boolean; status?: 'submitted' | 'late'; errorCode?: string } {
  const nowMs = (params.now ?? new Date()).getTime();
  const opensMs = new Date(params.opensAt).getTime();
  if (nowMs < opensMs) {
    return { allowed: false, errorCode: 'ASSIGNMENT_NOT_OPEN' };
  }
  if (!params.closesAt) {
    return { allowed: true, status: 'submitted' };
  }
  const closesMs = new Date(params.closesAt).getTime();
  const cutoffMs =
    closesMs + Math.max(0, Number(params.lateCutoffDays ?? 0)) * 24 * 60 * 60 * 1000;
  if (nowMs > cutoffMs) {
    return { allowed: false, errorCode: 'ASSIGNMENT_WINDOW_CLOSED' };
  }
  return {
    allowed: true,
    status: nowMs > closesMs ? 'late' : 'submitted',
  };
}

export function normalizeBatchTimelineForDraft(input: {
  enrollmentOpensAt?: string | null;
  enrollmentClosesAt?: string | null;
  startsOn?: string | null;
  endsOn?: string | null;
  now?: Date;
}): {
  enrollmentOpensAt: string;
  enrollmentClosesAt: string;
  startsOn: string;
  endsOn: string;
} {
  const nowMs = (input.now ?? new Date()).getTime();
  const parseValidMs = (val?: string | null): number | null => {
    if (!val) return null;
    const ms = new Date(val).getTime();
    return Number.isFinite(ms) ? ms : null;
  };

  const rawOpen = parseValidMs(input.enrollmentOpensAt);
  const rawClose = parseValidMs(input.enrollmentClosesAt);
  const rawStart = parseValidMs(input.startsOn);
  const rawEnd = parseValidMs(input.endsOn);

  const openMs = rawOpen ?? nowMs + 60 * 60 * 1000;

  let closeMs = rawClose ?? Math.max(openMs, nowMs + 2 * 24 * 60 * 60 * 1000);
  if (closeMs < openMs) closeMs = openMs;

  let startMs = rawStart ?? Math.max(closeMs, nowMs + 3 * 24 * 60 * 60 * 1000);
  if (rawStart !== null && rawClose === null && closeMs > rawStart) {
    closeMs = Math.max(openMs, rawStart);
  }
  if (startMs < closeMs) startMs = closeMs;

  let endMs = rawEnd ?? startMs + 30 * 24 * 60 * 60 * 1000;
  if (endMs <= startMs) {
    endMs = startMs + 2 * 60 * 60 * 1000;
  }

  return {
    enrollmentOpensAt: new Date(openMs).toISOString(),
    enrollmentClosesAt: new Date(closeMs).toISOString(),
    startsOn: new Date(startMs).toISOString(),
    endsOn: new Date(endMs).toISOString(),
  };
}

export function splitSelfPacedAndBatchPayments<T extends Pick<Payment, 'batch_id' | 'status'>>(
  payments: T[]
): {
  selfPaced: T[];
  batch: T[];
} {
  const selfPaced: T[] = [];
  const batch: T[] = [];
  for (const p of payments) {
    if (p.batch_id) {
      batch.push(p);
    } else {
      selfPaced.push(p);
    }
  }
  return { selfPaced, batch };
}

/**
 * Exponential retry delay in minutes for batch_email_outbox,
 * matching complete_batch_email_outbox(): LEAST(60, 2^nextAttempt).
 */
export function computeOutboxNextRetryMinutes(completedAttempts: number): number {
  const safeAttempts = Math.max(1, Math.floor(completedAttempts));
  return Math.min(60, Math.pow(2, safeAttempts));
}

export function isGmailDailyLimitWarning(sentLast24h: number, softThreshold = 400): boolean {
  return Number(sentLast24h || 0) >= softThreshold;
}

/**
 * Computes offsetMs = serverMs - localMidpointMs so wrong device clocks
 * never skew UI lock/unlock badges or reservation countdowns.
 */
export function computeServerClockOffsetMs(
  serverIso: string,
  clientBeforeMs: number,
  clientAfterMs: number
): number {
  const serverMs = new Date(serverIso).getTime();
  if (!Number.isFinite(serverMs)) return 0;
  const midpointMs = Math.round((clientBeforeMs + clientAfterMs) / 2);
  return serverMs - midpointMs;
}

export function getAdjustedServerNowMs(offsetMs: number, deviceNowMs = Date.now()): number {
  return deviceNowMs + (Number.isFinite(offsetMs) ? offsetMs : 0);
}

export function formatCountdownDuration(
  targetIso: string | null | undefined,
  nowMs: number
): { expired: boolean; totalSeconds: number; label: string } {
  if (!targetIso) return { expired: true, totalSeconds: 0, label: '0m' };
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return { expired: true, totalSeconds: 0, label: '0m' };
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return { expired: true, totalSeconds: 0, label: '0m' };

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days >= 2) {
    return { expired: false, totalSeconds, label: `${days}d ${hours}h` };
  }
  if (days === 1) {
    return { expired: false, totalSeconds, label: `1d ${hours}h ${minutes}m` };
  }
  if (hours >= 1) {
    return { expired: false, totalSeconds, label: `${hours}h ${minutes}m` };
  }
  if (minutes >= 1) {
    return { expired: false, totalSeconds, label: `${minutes}m ${seconds}s` };
  }
  return { expired: false, totalSeconds, label: `${seconds}s` };
}

export type BatchCatalogChipType =
  | 'open'
  | 'starts_in'
  | 'full'
  | 'closed'
  | 'running'
  | 'completed';

export function getBatchCatalogCardState(
  batch: {
    status: string;
    seats_total: number;
    enrollment_opens_at: string;
    enrollment_closes_at: string;
    starts_on: string;
    ends_on: string;
  },
  seatsUsed: number,
  nowMs: number
): { chipType: BatchCatalogChipType; startsInDays?: number; seatsLeft: number } {
  const seatsLeft = Math.max(0, Number(batch.seats_total || 0) - Number(seatsUsed || 0));
  const opensMs = new Date(batch.enrollment_opens_at).getTime();
  const closesMs = new Date(batch.enrollment_closes_at).getTime();
  const startsMs = new Date(batch.starts_on).getTime();

  if (batch.status === 'completed' || nowMs >= new Date(batch.ends_on).getTime()) {
    return { chipType: 'completed', seatsLeft };
  }
  if (batch.status === 'cancelled') {
    return { chipType: 'closed', seatsLeft };
  }
  if (nowMs < opensMs || nowMs > closesMs || !['open', 'running'].includes(batch.status)) {
    return { chipType: 'closed', seatsLeft };
  }
  if (seatsLeft <= 0) {
    return { chipType: 'full', seatsLeft: 0 };
  }
  if (batch.status === 'running' || nowMs >= startsMs) {
    return { chipType: 'running', seatsLeft };
  }
  const daysUntilStart = Math.max(0, Math.ceil((startsMs - nowMs) / (24 * 60 * 60 * 1000)));
  if (daysUntilStart > 0) {
    return { chipType: 'starts_in', startsInDays: daysUntilStart, seatsLeft };
  }
  return { chipType: 'open', seatsLeft };
}

export function evaluateBatchItemLockState(
  item: {
    kind: string;
    opens_at: string;
    closes_at?: string | null;
  },
  nowMs: number,
  options?: { lateCutoffDays?: number }
): {
  state: 'locked' | 'open' | 'closed';
  effectiveOpensAtIso: string;
  opensCountdown: string;
  closesCountdown: string;
} {
  const opensMs = new Date(item.opens_at).getTime();
  const effectiveOpensMs =
    item.kind === 'live_class' ? opensMs - 10 * 60 * 1000 : opensMs;
  const effectiveOpensAtIso = new Date(effectiveOpensMs).toISOString();

  if (nowMs < effectiveOpensMs) {
    return {
      state: 'locked',
      effectiveOpensAtIso,
      opensCountdown: formatCountdownDuration(effectiveOpensAtIso, nowMs).label,
      closesCountdown: '',
    };
  }

  if (item.closes_at) {
    const closesMs = new Date(item.closes_at).getTime();
    const graceMs =
      item.kind === 'assignment'
        ? Math.max(0, Number(options?.lateCutoffDays ?? 0)) * 24 * 60 * 60 * 1000
        : 0;
    if (nowMs > closesMs + graceMs) {
      return {
        state: 'closed',
        effectiveOpensAtIso,
        opensCountdown: '',
        closesCountdown: '0m',
      };
    }
    return {
      state: 'open',
      effectiveOpensAtIso,
      opensCountdown: '',
      closesCountdown: formatCountdownDuration(item.closes_at, nowMs).label,
    };
  }

  return {
    state: 'open',
    effectiveOpensAtIso,
    opensCountdown: '',
    closesCountdown: '',
  };
}

export function formatOpensAtBadge(
  isoString: string,
  timezone = 'Asia/Kolkata',
  locale = 'en-IN'
): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    const weekday = new Intl.DateTimeFormat(locale, { timeZone: timezone, weekday: 'short' }).format(date);
    const day = new Intl.DateTimeFormat(locale, { timeZone: timezone, day: 'numeric' }).format(date);
    const month = new Intl.DateTimeFormat(locale, { timeZone: timezone, month: 'short' }).format(date);
    const time = new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
    return `${weekday} ${day} ${month}, ${time}`;
  } catch {
    return date.toISOString();
  }
}

export interface BatchPublishValidationInput {
  batchName: string;
  seatsTotal: number;
  enrollmentOpensAt?: string | null;
  enrollmentClosesAt?: string | null;
  startsOn?: string | null;
  endsOn?: string | null;
  mode: 'online' | 'in_person' | 'hybrid';
  venue?: string | null;
  meetingLink?: string | null;
  isPaid: boolean;
  price: number;
  hasPaymentDetails: boolean;
  passCredits: number;
  scheduledItems: Array<{ credits_max: number }>;
  isAlreadyPublished?: boolean;
  now?: Date;
}

export interface BatchPublishValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateBatchPublishConfig(
  input: BatchPublishValidationInput
): BatchPublishValidationResult {
  const errors: string[] = [];
  const now = input.now ?? new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  if (!input.batchName || !input.batchName.trim()) {
    errors.push('Enter a Batch Name in Batch Details.');
  }
  if (!Number.isInteger(input.seatsTotal) || input.seatsTotal < 1) {
    errors.push('Total batch seats must be at least 1.');
  }

  const openMs = input.enrollmentOpensAt ? new Date(input.enrollmentOpensAt).getTime() : NaN;
  const closeMs = input.enrollmentClosesAt ? new Date(input.enrollmentClosesAt).getTime() : NaN;
  const startMs = input.startsOn ? new Date(input.startsOn).getTime() : NaN;
  const endMs = input.endsOn ? new Date(input.endsOn).getTime() : NaN;

  if ([openMs, closeMs, startMs, endMs].some((ms) => Number.isNaN(ms))) {
    errors.push('Set enrollment open/close dates and batch start/end dates.');
  } else {
    if (!input.isAlreadyPublished && openMs < startOfToday) {
      errors.push('Batch dates cannot be in the past.');
    }
    if (openMs > closeMs) {
      errors.push('Enrollment closes time must be on or after enrollment opens time.');
    }
    if (closeMs > startMs) {
      errors.push('Enrollment must close on or before the batch start date.');
    }
    if (startMs >= endMs) {
      errors.push('Batch end date must be after the batch start date.');
    }
  }

  if ((input.mode === 'in_person' || input.mode === 'hybrid') && !input.venue?.trim()) {
    errors.push('Enter a venue for in-person / hybrid mode.');
  }
  if ((input.mode === 'online' || input.mode === 'hybrid') && !input.meetingLink?.trim()) {
    errors.push('Enter a meeting link for online / hybrid mode.');
  }

  if (!Array.isArray(input.scheduledItems) || input.scheduledItems.length === 0) {
    errors.push('Schedule at least one live class, lesson, assignment, or exam item.');
  }

  const totalMaxCredits = (input.scheduledItems || []).reduce(
    (sum, item) => sum + Math.max(0, Number(item.credits_max || 0)),
    0
  );
  if (input.passCredits < 0) {
    errors.push('Pass credits cannot be negative.');
  } else if (input.scheduledItems.length > 0 && input.passCredits > totalMaxCredits) {
    errors.push(
      `Pass credits (${input.passCredits}) cannot exceed total scheduled credits (${totalMaxCredits}).`
    );
  }

  if (input.isPaid) {
    if (!Number.isFinite(input.price) || input.price <= 0) {
      errors.push('Paid batch requires a price greater than ₹0.');
    }
    if (!input.hasPaymentDetails) {
      errors.push('Configure UPI ID / bank payment details in Platform Settings before publishing a paid batch.');
    }
  }

  return { valid: errors.length === 0, errors };
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export interface GeneratedBatchScheduleDraftItem {
  id: string;
  kind: 'lesson' | 'live_class' | 'assignment' | 'exam';
  ref_id?: string | null;
  title: string;
  opens_at: string;
  closes_at?: string | null;
  credits_max: number;
  is_mandatory: boolean;
}

export function generateDefaultBatchScheduleItems(params: {
  startsOnIso: string;
  endsOnIso: string;
  classDays: string[];
  startTime24: string;
  endTime24: string;
  liveCreditsEach: number;
  assignmentCreditsEach: number;
  examCredits: number;
  maxLiveClasses?: number;
}): GeneratedBatchScheduleDraftItem[] {
  const start = new Date(params.startsOnIso);
  const end = new Date(params.endsOnIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return [];
  }

  const targetDays = new Set(
    (params.classDays.length > 0 ? params.classDays : ['Mon', 'Wed', 'Fri'])
      .map((d) => WEEKDAY_INDEX[d])
      .filter((n) => n !== undefined)
  );
  const [sh, sm] = (params.startTime24 || '18:00').split(':').map((n) => parseInt(n, 10) || 0);
  const [eh, em] = (params.endTime24 || '19:30').split(':').map((n) => parseInt(n, 10) || 0);

  const items: GeneratedBatchScheduleDraftItem[] = [];
  const cap = Math.max(1, params.maxLiveClasses ?? 12);
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);

  let classNum = 1;
  while (cursor <= end && classNum <= cap) {
    if (targetDays.has(cursor.getDay())) {
      const openDt = new Date(cursor);
      openDt.setHours(sh, sm, 0, 0);
      const closeDt = new Date(cursor);
      closeDt.setHours(eh, em, 0, 0);
      if (closeDt <= openDt) {
        closeDt.setTime(openDt.getTime() + 90 * 60 * 1000);
      }
      if (openDt >= start && openDt <= end) {
        items.push({
          id: `draft-live-${classNum}`,
          kind: 'live_class',
          title: `Live Class ${classNum}`,
          opens_at: openDt.toISOString(),
          closes_at: closeDt.toISOString(),
          credits_max: Math.max(0, Number(params.liveCreditsEach || 2)),
          is_mandatory: false,
        });
        classNum += 1;
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  if (items.length === 0) {
    const fallbackOpen = new Date(start.getTime() + 60 * 60 * 1000);
    const fallbackClose = new Date(fallbackOpen.getTime() + 90 * 60 * 1000);
    items.push({
      id: 'draft-live-1',
      kind: 'live_class',
      title: 'Orientation & Kickoff Live Class',
      opens_at: fallbackOpen.toISOString(),
      closes_at: fallbackClose.toISOString(),
      credits_max: Math.max(0, Number(params.liveCreditsEach || 2)),
      is_mandatory: false,
    });
  }

  const midpointMs = Math.round((start.getTime() + end.getTime()) / 2);
  items.push({
    id: 'draft-asg-1',
    kind: 'assignment',
    title: 'Cohort Practice Assignment',
    opens_at: start.toISOString(),
    closes_at: new Date(midpointMs).toISOString(),
    credits_max: Math.max(0, Number(params.assignmentCreditsEach || 5)),
    is_mandatory: false,
  });

  const examOpen = new Date(Math.max(start.getTime(), end.getTime() - 2 * 60 * 60 * 1000));
  items.push({
    id: 'draft-exam-1',
    kind: 'exam',
    title: 'Final Batch Examination',
    opens_at: examOpen.toISOString(),
    closes_at: end.toISOString(),
    credits_max: Math.max(0, Number(params.examCredits || 20)),
    is_mandatory: true,
  });

  return items;
}

export function exportBatchApplicantsCsv(
  applicants: Array<{
    status: string;
    waitlist_position?: number | null;
    joined_at?: string | null;
    refund_followup_needed?: boolean;
    student?: {
      full_name?: string | null;
      email?: string | null;
      phone?: string | null;
      college_name?: string | null;
      department?: string | null;
    };
    payment?: {
      status?: string | null;
      amount?: number | null;
      reference_code?: string | null;
      utr?: string | null;
    } | null;
  }>
): string {
  const esc = (val: unknown) => {
    const s = String(val ?? '').replace(/\r?\n/g, ' ');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = [
    'Student Name',
    'Email',
    'Phone',
    'College',
    'Department',
    'Seat Status',
    'Waitlist Position',
    'Payment Status',
    'Amount',
    'Reference Code',
    'UTR',
    'Refund Follow-up Needed',
    'Joined At',
  ]
    .map(esc)
    .join(',');

  const lines = applicants.map((row) =>
    [
      row.student?.full_name || '',
      row.student?.email || '',
      row.student?.phone || '',
      row.student?.college_name || '',
      row.student?.department || '',
      row.status,
      row.waitlist_position ?? '',
      row.payment?.status || 'none',
      row.payment?.amount ?? '',
      row.payment?.reference_code || '',
      row.payment?.utr || '',
      row.refund_followup_needed ? 'YES' : 'NO',
      row.joined_at || '',
    ]
      .map(esc)
      .join(',')
  );

  return [header, ...lines].join('\n');
}

export function computeLiveAttendanceCredits(params: {
  creditsMax: number;
  attendanceStatus?: 'present' | 'late' | 'absent' | 'excused' | null;
  watchedRecordingWithinWindow?: boolean;
  recordingPartialCreditEnabled?: boolean;
  recordingPartialCreditPercent?: number;
}): { awarded: number; excludedFromMax: boolean; detail: string } {
  const max = Math.max(0, Number(params.creditsMax || 0));
  if (params.attendanceStatus === 'excused') {
    return { awarded: 0, excludedFromMax: true, detail: 'Excused (excluded from max)' };
  }
  if (params.attendanceStatus === 'present') {
    return { awarded: max, excludedFromMax: false, detail: 'Present (100%)' };
  }
  if (params.attendanceStatus === 'late') {
    return { awarded: Math.round(max * 0.5 * 100) / 100, excludedFromMax: false, detail: 'Late join (50%)' };
  }
  if (params.recordingPartialCreditEnabled && params.watchedRecordingWithinWindow) {
    const pct = Math.min(100, Math.max(0, Number(params.recordingPartialCreditPercent ?? 25)));
    return {
      awarded: Math.round(max * (pct / 100) * 100) / 100,
      excludedFromMax: false,
      detail: `Watched recording (${pct}%)`,
    };
  }
  return { awarded: 0, excludedFromMax: false, detail: 'Absent' };
}

export function computeAssignmentCredits(params: {
  creditsMax: number;
  marksObtained: number;
  maxMarks: number;
  daysLate: number;
  latePenaltyPercentPerDay: number;
  lateCutoffDays: number;
}): { awarded: number; detail: string } {
  const max = Math.max(0, Number(params.creditsMax || 0));
  const daysLate = Math.max(0, Math.ceil(Number(params.daysLate || 0)));
  const cutoff = Math.max(0, Number(params.lateCutoffDays || 0));

  if (daysLate > cutoff) {
    return { awarded: 0, detail: 'Submitted after late cutoff' };
  }

  const ratio = Math.min(1, Math.max(0, Number(params.marksObtained || 0) / Math.max(1, Number(params.maxMarks || 100))));
  const penaltyPct = Math.min(100, daysLate * Math.max(0, Number(params.latePenaltyPercentPerDay || 0)));
  const multiplier = Math.max(0, (100 - penaltyPct) / 100);
  const awarded = Math.round(max * ratio * multiplier * 100) / 100;

  if (daysLate > 0) {
    return {
      awarded,
      detail: `Late by ${daysLate} day${daysLate === 1 ? '' : 's'}, -${Math.round(penaltyPct)}%`,
    };
  }
  return { awarded, detail: `Graded (${params.marksObtained}/${params.maxMarks})` };
}

export function computeExamCredits(params: {
  creditsMax: number;
  score: number;
  totalMarks: number;
}): number {
  const max = Math.max(0, Number(params.creditsMax || 0));
  const ratio = Math.min(1, Math.max(0, Number(params.score || 0) / Math.max(1, Number(params.totalMarks || 100))));
  return Math.round(max * ratio * 100) / 100;
}

export type BatchPassAdvisorStatus = 'passed' | 'on_track' | 'at_risk' | 'cannot_pass';

export function evaluateBatchPassStatusAdvisor(params: {
  earnedCredits: number;
  passCredits: number;
  remainingEarnable: number;
  attendancePercent?: number;
  minAttendancePercent?: number | null;
  eligible?: boolean;
}): BatchPassAdvisorStatus {
  const earned = Number(params.earnedCredits || 0);
  const pass = Number(params.passCredits || 0);
  const remaining = Math.max(0, Number(params.remainingEarnable || 0));

  if (params.eligible || (earned >= pass && (params.minAttendancePercent == null || Number(params.attendancePercent ?? 100) >= params.minAttendancePercent))) {
    return 'passed';
  }
  if (earned + remaining < pass) {
    return 'cannot_pass';
  }
  const margin = earned + remaining - pass;
  if (margin <= Math.max(5, pass * 0.15) || (params.minAttendancePercent != null && Number(params.attendancePercent ?? 100) < params.minAttendancePercent)) {
    return 'at_risk';
  }
  return 'on_track';
}

export function exportBatchCreditsCsv(
  students: Array<{
    full_name: string;
    email: string;
    earned_credits: number;
    effective_max: number;
    remaining_earnable: number;
    eligible: boolean;
  }>,
  passCredits: number
): string {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = [
    'Student Name',
    'Email',
    'Credits Earned',
    'Effective Max',
    'Pass Mark',
    'Remaining Earnable',
    'Status',
  ]
    .map(esc)
    .join(',');
  const lines = students.map((s) =>
    [
      s.full_name,
      s.email,
      s.earned_credits,
      s.effective_max,
      passCredits,
      s.remaining_earnable,
      evaluateBatchPassStatusAdvisor({
        earnedCredits: s.earned_credits,
        passCredits,
        remainingEarnable: s.remaining_earnable,
        eligible: s.eligible,
      }),
    ]
      .map(esc)
      .join(',')
  );
  return [header, ...lines].join('\n');
}
