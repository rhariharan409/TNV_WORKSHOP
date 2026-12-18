export type LiveSessionPlatform = 'Google Meet' | 'Zoom' | 'Microsoft Teams' | string;

export interface LiveSessionTimingLike {
  scheduled_date: string;
  start_time: string;
  end_time: string;
  ended_at?: string | null;
  status?: string | null;
}

export interface LiveSessionTimingResult {
  status: 'upcoming' | 'live' | 'ended';
  isLive: boolean;
  canJoin: boolean;
  label: string;
  variant: 'brand' | 'rose' | 'slate';
  countdown: string;
}

const KNOWN_PLACEHOLDER_LINKS = new Set([
  'https://meet.google.com/tnv-work-live',
]);

/**
 * Returns local calendar date formatted as YYYY-MM-DD without UTC day-shift bugs.
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns local wall-clock time formatted as HH:MM.
 */
export function getLocalTimeString(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Normalizes and validates a meeting URL according to the selected platform.
 * Supports Google Meet (standard xxx-xxxx-xxx, custom/lookup links, and optional https:// prefix),
 * Zoom (preserving query parameters such as ?pwd=...), and Microsoft Teams.
 */
export function normalizeAndValidateMeetingLink(
  rawInput: string,
  platform: LiveSessionPlatform = 'Google Meet'
): { valid: boolean; normalizedUrl: string; error?: string } {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Meeting link is required.',
    };
  }

  // Allow users to paste links without scheme (e.g. "meet.google.com/abc-defg-hij")
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      valid: false,
      normalizedUrl: trimmed,
      error: 'Enter a valid HTTPS meeting link (for example, https://meet.google.com/abc-defg-hij).',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalizedUrl: trimmed,
      error: 'Meeting link must use secure https:// protocol.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname.replace(/\/+$/, '');

  if (platform === 'Google Meet') {
    if (host !== 'meet.google.com') {
      return {
        valid: false,
        normalizedUrl: trimmed,
        error: 'Google Meet links must start with https://meet.google.com/',
      };
    }

    const codeSegment = pathname.replace(/^\/+/, '').toLowerCase();
    // Accept standard 3-4-3 code, /lookup/..., /_meet/..., or Workspace custom room names
    const isStandardMeet = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(codeSegment);
    const isLookupOrCustomMeet =
      /^(lookup\/[a-z0-9_-]{3,}|[a-z0-9][a-z0-9-]{2,})$/.test(codeSegment) &&
      codeSegment !== 'new';

    if (!isStandardMeet && !isLookupOrCustomMeet) {
      return {
        valid: false,
        normalizedUrl: trimmed,
        error: 'Invalid Google Meet link. Use format https://meet.google.com/abc-defg-hij',
      };
    }

    const normalizedMeet = `https://meet.google.com/${codeSegment}`;
    if (KNOWN_PLACEHOLDER_LINKS.has(normalizedMeet)) {
      return {
        valid: false,
        normalizedUrl: normalizedMeet,
        error: 'Please replace the sample placeholder link with a real meeting link.',
      };
    }

    return {
      valid: true,
      normalizedUrl: normalizedMeet,
    };
  }

  if (platform === 'Zoom') {
    const isZoomHost = host === 'zoom.us' || host.endsWith('.zoom.us');
    if (!isZoomHost || !/^\/(j|w|my|wc)\/[a-zA-Z0-9._-]+/.test(pathname)) {
      return {
        valid: false,
        normalizedUrl: trimmed,
        error: 'Invalid Zoom link. Expected https://zoom.us/j/... (passcode query params are preserved).',
      };
    }
    return {
      valid: true,
      normalizedUrl: `https://${host}${pathname}${parsed.search}`,
    };
  }

  if (platform === 'Microsoft Teams') {
    const isTeamsHost =
      host === 'teams.microsoft.com' ||
      host === 'teams.live.com' ||
      host.endsWith('.teams.microsoft.com');
    if (!isTeamsHost || pathname.length < 2) {
      return {
        valid: false,
        normalizedUrl: trimmed,
        error: 'Invalid Teams link. Must use teams.microsoft.com or teams.live.com.',
      };
    }
    return {
      valid: true,
      normalizedUrl: `https://${host}${pathname}${parsed.search}`,
    };
  }

  // Fallback for any custom platform string
  if (pathname.length < 2) {
    return {
      valid: false,
      normalizedUrl: trimmed,
      error: 'Meeting link URL must include a valid room path.',
    };
  }

  return {
    valid: true,
    normalizedUrl: `https://${host}${pathname}${parsed.search}`,
  };
}

/**
 * Checks whether a stored meeting_link is safe and non-placeholder before opening in a browser tab.
 */
export function isSafeJoinableMeetingUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const normalized = `https://${parsed.hostname.toLowerCase()}${parsed.pathname.replace(/\/+$/, '').toLowerCase()}`;
    if (KNOWN_PLACEHOLDER_LINKS.has(normalized)) return false;
    return parsed.pathname.replace(/\/+$/, '').length >= 2;
  } catch {
    return false;
  }
}

/**
 * Validates that scheduledDate is YYYY-MM-DD and endTime is strictly after startTime.
 */
export function validateLiveSessionTimeRange(
  scheduledDate: string,
  startTime: string,
  endTime: string
): { valid: boolean; error?: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate || '')) {
    return { valid: false, error: 'Please choose a valid scheduled date.' };
  }
  const startMatch = /^(\d{2}):(\d{2})/.exec(startTime || '');
  const endMatch = /^(\d{2}):(\d{2})/.exec(endTime || '');
  if (!startMatch || !endMatch) {
    return { valid: false, error: 'Please provide valid start and end times.' };
  }

  const startMins = Number(startMatch[1]) * 60 + Number(startMatch[2]);
  const endMins = Number(endMatch[1]) * 60 + Number(endMatch[2]);

  if (endMins <= startMins) {
    return { valid: false, error: 'End time must be after start time.' };
  }
  return { valid: true };
}

/**
 * Computes consistent timing status across Admin, Instructor, and Student Live Session views.
 * Explicit `ended_at` / `status === 'ended'` always takes precedence over scheduled start time.
 */
export function getLiveSessionTimingState(
  session: LiveSessionTimingLike,
  now: Date = new Date()
): LiveSessionTimingResult {
  if (session.status === 'ended' || Boolean(session.ended_at)) {
    return {
      status: 'ended',
      isLive: false,
      canJoin: false,
      label: 'Concluded',
      variant: 'slate',
      countdown: 'Session Ended',
    };
  }

  try {
    const [y, m, d] = (session.scheduled_date || '').split('-').map(Number);
    const [sh, sm] = (session.start_time || '').split(':').map(Number);
    const [eh, em] = (session.end_time || '').split(':').map(Number);

    if ([y, m, d, sh, sm, eh, em].some((n) => Number.isNaN(n))) {
      return {
        status: 'upcoming',
        isLive: false,
        canJoin: false,
        label: 'Scheduled',
        variant: 'brand',
        countdown: 'Scheduled',
      };
    }

    const startDateTime = new Date(y, m - 1, d, sh, sm, 0);
    const endDateTime = new Date(y, m - 1, d, eh, em, 0);

    // Invalid / inverted time window or past end time is treated as concluded immediately
    if (endDateTime <= startDateTime || now > endDateTime) {
      return {
        status: 'ended',
        isLive: false,
        canJoin: false,
        label: 'Concluded',
        variant: 'slate',
        countdown: 'Concluded',
      };
    }

    // Student room unlocks 10 minutes before scheduled start time
    const accessOpenTime = new Date(startDateTime.getTime() - 10 * 60 * 1000);
    if (now >= accessOpenTime && now <= endDateTime) {
      return {
        status: 'live',
        isLive: true,
        canJoin: true,
        label: 'LIVE NOW',
        variant: 'rose',
        countdown: 'Session in progress',
      };
    }

    const diffMs = Math.max(0, startDateTime.getTime() - now.getTime());
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    let countdown = '';
    if (diffHrs >= 24) {
      const days = Math.floor(diffHrs / 24);
      countdown = `Opens in ${days} day${days > 1 ? 's' : ''}`;
    } else if (diffHrs > 0) {
      countdown = `Opens in ${diffHrs}h ${diffMins}m`;
    } else {
      countdown = `Opens in ${Math.max(1, diffMins)} min${diffMins > 1 ? 's' : ''}`;
    }

    return {
      status: 'upcoming',
      isLive: false,
      canJoin: false,
      label: 'Upcoming',
      variant: 'brand',
      countdown,
    };
  } catch {
    return {
      status: 'upcoming',
      isLive: false,
      canJoin: false,
      label: 'Scheduled',
      variant: 'brand',
      countdown: 'Scheduled',
    };
  }
}

/**
 * Formats Supabase / Postgres / RLS errors from live_sessions or attendance operations
 * into clear, actionable messages for admins, instructors, and students.
 */
export function formatLiveSessionError(
  err: unknown,
  fallback: string = 'Live session operation failed.'
): string {
  const anyErr = err as { code?: string; message?: string; details?: string } | null;
  const code = anyErr?.code || '';
  const msg = typeof err === 'string' ? err : anyErr?.message || '';
  const lower = msg.toLowerCase();

  if (code === '42501' || lower.includes('row-level security policy')) {
    return 'Permission denied: You can only create, edit, end, or delete live sessions for courses assigned to you.';
  }
  if (code === '22P02' && lower.includes('notification_type')) {
    return 'Database trigger migration needed: run migration 20240101000029_fix_live_sessions_rls_and_rpcs.sql to fix live session notification enum.';
  }
  if (code === '42P01' && lower.includes('enrollments')) {
    return 'Attendance RPC migration needed: run migration 20240101000029_fix_live_sessions_rls_and_rpcs.sql to align join/check-in with course_enrollments.';
  }
  if (code === '23503' && lower.includes('course_id')) {
    return 'Selected course was not found in the database. Refresh and select a valid course.';
  }
  if (code === 'PGRST116' || lower.includes('multiple (or no) rows returned')) {
    return 'Live session not found or you do not have permission to modify it.';
  }

  return msg.trim() || fallback;
}
