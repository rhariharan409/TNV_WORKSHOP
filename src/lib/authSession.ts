export interface SessionExpiryCandidate {
  expires_at?: number | null;
}

/**
 * Checks if a Supabase session JWT is missing, expired, or within `bufferSeconds` of expiry.
 */
export function isSessionExpiringSoon(
  session: SessionExpiryCandidate | null | undefined,
  nowMs: number = Date.now(),
  bufferSeconds: number = 60
): boolean {
  if (!session || session.expires_at == null) {
    return false;
  }
  const expiresAtMs = session.expires_at * 1000;
  return expiresAtMs - nowMs <= bufferSeconds * 1000;
}

/**
 * Determines whether an `onAuthStateChange` event represents an explicit logout
 * (where React auth state and cached profile must be cleared).
 *
 * Transient events such as `INITIAL_SESSION` with a momentarily null session,
 * failed token refreshes, or offline errors must NOT drop an authenticated session.
 */
export function shouldClearUserOnAuthEvent(
  event: string,
  hasSessionUser: boolean
): boolean {
  if (event === 'SIGNED_OUT') {
    return true;
  }
  // USER_DELETED / explicit revocation with no user
  if (event === 'USER_DELETED' && !hasSessionUser) {
    return true;
  }
  return false;
}

/**
 * Returns true if the error indicates an HTTP 401 / invalid or expired JWT
 * (as opposed to 403 authorization, 404, 5xx, RLS, or transient network failures).
 */
export function isAuthExpiredError(err: unknown): boolean {
  if (!err) return false;
  const anyErr = err as Record<string, unknown>;
  const status =
    typeof anyErr.status === 'number'
      ? anyErr.status
      : typeof (anyErr.context as Record<string, unknown> | undefined)?.status === 'number'
        ? ((anyErr.context as Record<string, unknown>).status as number)
        : undefined;

  if (status === 401) {
    return true;
  }

  const msg = extractRawErrorMessage(err).toLowerCase();
  return (
    msg.includes('jwt expired') ||
    msg.includes('invalid jwt') ||
    msg.includes('token has expired') ||
    msg.includes('invalid refresh token') ||
    msg.includes('refresh_token_not_found') ||
    msg.includes('status 401') ||
    msg.includes('http 401')
  );
}

/**
 * Returns true if an error is clearly transient/network/server-side and should
 * NEVER cause the user to be signed out.
 */
export function isTransientOrNonAuthError(err: unknown): boolean {
  if (!err) return true;
  return !isAuthExpiredError(err);
}

/**
 * Extracts a concise, user-friendly error message from Errors, Supabase responses,
 * Edge Function error payloads, JSON error strings, or unknown thrown values.
 */
export function formatUserFriendlyError(
  err: unknown,
  fallback: string = 'An unexpected error occurred. Please try again.'
): string {
  const raw = extractRawErrorMessage(err).trim();
  if (!raw) return fallback;

  // Attempt to unwrap JSON error bodies like {"error": "..."} or {"message": "..."}
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const nested = parsed.error || parsed.message || parsed.msg || parsed.error_description;
      if (typeof nested === 'string' && nested.trim()) {
        return nested.trim();
      }
    } catch {
      // Keep raw string
    }
  }

  // Strip noisy prefixes
  const cleaned = raw
    .replace(/^Error:\s*/i, '')
    .replace(/^FunctionsHttpError:\s*/i, '')
    .trim();

  return cleaned || fallback;
}

function extractRawErrorMessage(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message || '';
  if (typeof err === 'object' && err !== null) {
    const obj = err as Record<string, unknown>;
    for (const key of ['message', 'error_description', 'error', 'msg', 'details']) {
      const val = obj[key];
      if (typeof val === 'string' && val.trim()) {
        return val;
      }
    }
    if (obj.reason !== undefined) {
      return extractRawErrorMessage(obj.reason);
    }
  }
  return '';
}

export interface GlobalErrorEventDetail {
  message: string;
  severity?: 'error' | 'warning' | 'info';
}

export const APP_ERROR_EVENT = 'tnv:app-error';

/**
 * Dispatches a global error toast notification safely from anywhere
 * (non-React modules such as dataProvider / supabase helpers).
 */
export function reportGlobalError(
  err: unknown,
  fallback?: string,
  severity: 'error' | 'warning' | 'info' = 'error'
): string {
  const message = formatUserFriendlyError(err, fallback);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new CustomEvent<GlobalErrorEventDetail>(APP_ERROR_EVENT, {
        detail: { message, severity },
      })
    );
  }
  return message;
}
