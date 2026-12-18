export interface LocalDateTimeParts {
  date: string; // YYYY-MM-DD in local timezone
  time24: string; // HH:mm in local timezone
}

/**
 * Converts a stored ISO timestamp (UTC or offset) or local YYYY-MM-DDTHH:mm string
 * into explicit local calendar date (YYYY-MM-DD) and local 24h time (HH:mm).
 * Avoids the bug where `iso.slice(0, 16)` treated UTC values as local wall clock.
 */
export function isoToLocalDateTime(value?: string | null): LocalDateTimeParts {
  if (!value || typeof value !== 'string') {
    return { date: '', time24: '' };
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return { date: '', time24: '' };
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return {
    date: `${year}-${month}-${day}`,
    time24: `${hours}:${minutes}`,
  };
}

/**
 * Combines a local YYYY-MM-DD date and HH:mm time in the user's timezone
 * into a canonical UTC ISO string for database persistence.
 */
export function localDateTimeToIso(dateStr: string, time24Str: string): string | null {
  if (!dateStr || !time24Str) return null;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const timeMatch = /^(\d{2}):(\d{2})/.exec(time24Str.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);

  const d = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (
    Number.isNaN(d.getTime()) ||
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d.toISOString();
}

/**
 * Formats YYYY-MM-DD + HH:mm in local time for display inside picker input button.
 */
export function formatLocalDateTimeButton(dateStr: string, time24Str: string): string {
  if (!dateStr) return '';
  const iso = localDateTimeToIso(dateStr, time24Str || '00:00');
  if (!iso) return dateStr;
  const d = new Date(iso);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

/**
 * Returns a human-readable local timezone indicator (e.g. "IST / UTC+05:30").
 */
export function getLocalTimeZoneBadge(date: Date = new Date()): string {
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  let zone = '';
  try {
    zone = Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
      .formatToParts(date)
      .find((p) => p.type === 'timeZoneName')?.value || '';
  } catch {
    zone = '';
  }
  const utcStr = `UTC${sign}${hh}:${mm}`;
  return zone && !zone.includes('GMT') ? `${zone} (${utcStr})` : utcStr;
}

export interface ValidateExamWindowOptions {
  nowMs?: number;
  initialStartIso?: string | null;
  initialEndIso?: string | null;
  isEdit?: boolean;
}

export interface ExamWindowValidationResult {
  valid: boolean;
  startError?: string;
  endError?: string;
  generalError?: string;
  startIso: string | null;
  endIso: string | null;
}

/**
 * Validates optional exam start & end date-times:
 * 1. Partial selection without complete date+time is rejected clearly.
 * 2. Past date/times are rejected (allowing unchanged legacy past values when editing another field).
 * 3. End date-time must be strictly after Start date-time when both are set.
 */
export function validateExamScheduleWindow(
  startParts: LocalDateTimeParts,
  endParts: LocalDateTimeParts,
  options: ValidateExamWindowOptions = {}
): ExamWindowValidationResult {
  const nowMs = options.nowMs ?? Date.now();
  // 60-second tolerance avoids false rejections when user picks the current minute
  const pastThresholdMs = nowMs - 60_000;

  let startIso: string | null = null;
  let endIso: string | null = null;

  if (startParts.date || startParts.time24) {
    if (!startParts.date || !startParts.time24) {
      const msg = 'Select both Start Date and Start Time (or clear both).';
      return { valid: false, startError: msg, generalError: msg, startIso: null, endIso: null };
    }
    startIso = localDateTimeToIso(startParts.date, startParts.time24);
    if (!startIso) {
      const msg = 'Invalid Start Date or Time.';
      return { valid: false, startError: msg, generalError: msg, startIso: null, endIso: null };
    }

    const startMs = new Date(startIso).getTime();
    const initialStartMs = options.initialStartIso ? new Date(options.initialStartIso).getTime() : null;
    const isUnchangedEdit =
      Boolean(options.isEdit) && initialStartMs !== null && Math.abs(startMs - initialStartMs) < 60_000;

    if (!isUnchangedEdit && startMs < pastThresholdMs) {
      const msg = 'Start Date & Time cannot be in the past.';
      return { valid: false, startError: msg, generalError: msg, startIso, endIso: null };
    }
  }

  if (endParts.date || endParts.time24) {
    if (!endParts.date || !endParts.time24) {
      const msg = 'Select both End Date and End Time (or clear both).';
      return { valid: false, endError: msg, generalError: msg, startIso, endIso: null };
    }
    endIso = localDateTimeToIso(endParts.date, endParts.time24);
    if (!endIso) {
      const msg = 'Invalid End Date or Time.';
      return { valid: false, endError: msg, generalError: msg, startIso, endIso: null };
    }

    const endMs = new Date(endIso).getTime();
    const initialEndMs = options.initialEndIso ? new Date(options.initialEndIso).getTime() : null;
    const isUnchangedEdit =
      Boolean(options.isEdit) && initialEndMs !== null && Math.abs(endMs - initialEndMs) < 60_000;

    if (!isUnchangedEdit && endMs < pastThresholdMs) {
      const msg = 'End Date & Time cannot be in the past.';
      return { valid: false, endError: msg, generalError: msg, startIso, endIso };
    }
  }

  if (startIso && endIso) {
    if (new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      const msg = 'End Date & Time must be strictly after Start Date & Time.';
      return { valid: false, endError: msg, generalError: msg, startIso, endIso };
    }
  }

  return {
    valid: true,
    startIso,
    endIso,
  };
}
