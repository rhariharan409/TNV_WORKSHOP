import { createClient, Session, SupabaseClient } from '@supabase/supabase-js';
import { isAuthExpiredError, isSessionExpiringSoon } from './authSession';
import { BRAND_LOG_PREFIX } from '../config/brand';

// Raw environment variables (with default production fallback for Vercel/cloud deployments)
const rawSupabaseUrl = (
  import.meta.env.VITE_SUPABASE_URL ||
  'https://hbocacibcgxkufvxhqpb.supabase.co'
).trim();
const rawSupabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_hGIEVnkNBHXh4FYLD7VWgw_MlXVnpXd'
).trim();

// Normalize the Supabase URL:
// Automatically strip trailing slashes and common accidental path suffixes like /rest/v1 or /rest/v1/
export const supabaseUrl = rawSupabaseUrl
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');

export const supabaseAnonKey = rawSupabaseAnonKey;

// Validation helpers
export const isSecretKeyDetected = (): boolean => {
  return (
    supabaseAnonKey.startsWith('sb_secret_') ||
    supabaseAnonKey.startsWith('service_role')
  );
};

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  hasUrl: boolean;
  hasKey: boolean;
  isSecretKey: boolean;
  url: string;
  errorMessage?: string;
}

export const getSupabaseConfigStatus = (): SupabaseConfigStatus => {
  const hasUrl = Boolean(supabaseUrl) && supabaseUrl.startsWith('https://');
  const isPlaceholderUrl =
    supabaseUrl.includes('sample-project-id') ||
    supabaseUrl.includes('your-project-id') ||
    supabaseUrl.includes('placeholder');
  const hasKey = Boolean(supabaseAnonKey);
  const isPlaceholderKey =
    supabaseAnonKey.includes('sample') ||
    supabaseAnonKey.includes('placeholder') ||
    supabaseAnonKey.includes('your-anon-key');
  const isSecret = isSecretKeyDetected();

  let errorMessage: string | undefined;

  if (isSecret) {
    errorMessage =
      'CRITICAL SECURITY RISK: A Secret Key (service_role) was detected in VITE_SUPABASE_ANON_KEY. ' +
      'Never expose your secret key in frontend client bundles! Replace it with your Publishable / Anon key in .env.';
  } else if (!hasUrl || isPlaceholderUrl) {
    errorMessage =
      'VITE_SUPABASE_URL is missing or using placeholder values. Please set your project URL in .env.';
  } else if (!hasKey || isPlaceholderKey) {
    errorMessage =
      'VITE_SUPABASE_ANON_KEY is missing or using placeholder values. Please set your anon key in .env.';
  }

  const isConfigured = hasUrl && !isPlaceholderUrl && hasKey && !isPlaceholderKey && !isSecret;

  return {
    isConfigured,
    hasUrl,
    hasKey,
    isSecretKey: isSecret,
    url: supabaseUrl,
    errorMessage,
  };
};

export const isSupabaseConfigured = (): boolean => {
  return getSupabaseConfigStatus().isConfigured;
};

// Console notifications on startup
if (typeof window !== 'undefined') {
  const status = getSupabaseConfigStatus();
  if (status.errorMessage) {
    if (status.isSecretKey) {
      console.error(`🚨 [${BRAND_LOG_PREFIX} Security Alert] ${status.errorMessage}`);
    } else {
      console.warn(`⚠️ [${BRAND_LOG_PREFIX} Configuration] ${status.errorMessage}`);
    }
  } else {
    console.info(`✅ [${BRAND_LOG_PREFIX}] Supabase configured with endpoint: ${supabaseUrl}`);
  }
}

// Client initialization with fallback
export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured() ? supabaseUrl : 'https://placeholder.supabase.co',
  isSupabaseConfigured() ? supabaseAnonKey : 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

let inFlightRefreshPromise: Promise<Session | null> | null = null;

/**
 * Serialized session refresh helper to prevent concurrent single-use refresh-token
 * rotation races across parallel API / Edge Function calls.
 * Never calls signOut() on transient network or non-auth errors.
 */
export async function forceRefreshSession(): Promise<Session | null> {
  if (!isSupabaseConfigured()) return null;
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  inFlightRefreshPromise = (async () => {
    let previousSession: Session | null = null;
    try {
      const { data: currentData } = await supabase.auth.getSession();
      previousSession = currentData?.session ?? null;

      const { data, error } = await supabase.auth.refreshSession();
      if (data?.session) {
        return data.session;
      }
      if (error) {
        if (!isAuthExpiredError(error) && previousSession) {
          console.warn('Transient session refresh failure; keeping existing session:', error.message);
          return previousSession;
        }
        console.warn('Supabase refreshSession failed:', error.message);
      }
      return null;
    } catch (err) {
      if (!isAuthExpiredError(err) && previousSession) {
        console.warn('Transient network error refreshing session; keeping existing session:', err);
        return previousSession;
      }
      console.warn('Unexpected error refreshing Supabase session:', err);
      return null;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

/**
 * Returns a fresh Supabase Session, proactively refreshing if missing or within
 * 60 seconds of JWT expiry. Safe to call concurrently.
 */
export async function ensureValidSession(): Promise<Session | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    const session = data?.session ?? null;
    if (error) {
      console.warn('getSession warning:', error.message);
    }
    if (session && !isSessionExpiringSoon(session, Date.now(), 60)) {
      return session;
    }
    // Missing or expiring soon -> serialize a single refresh attempt
    const refreshed = await forceRefreshSession();
    return refreshed ?? session;
  } catch (err) {
    console.warn('ensureValidSession fallback:', err);
    return null;
  }
}

/**
 * Convenience helper returning a fresh Bearer access token or null.
 */
export async function ensureValidAccessToken(): Promise<string | null> {
  const session = await ensureValidSession();
  return session?.access_token ?? null;
}

// Diagnostic live connection check
export const testSupabaseConnection = async (): Promise<{
  connected: boolean;
  message: string;
  statusCode?: number;
  tableCount?: number;
}> => {
  const status = getSupabaseConfigStatus();
  if (!status.isConfigured) {
    return {
      connected: false,
      message: status.errorMessage || 'Supabase credentials are not configured.',
    };
  }

  try {
    const { count, error, status: httpStatus } = await supabase
      .from('workshops')
      .select('*', { count: 'exact', head: true });

    if (error) {
      return {
        connected: false,
        message: `Database query failed: ${error.message} (${error.code || 'UNKNOWN'})`,
        statusCode: httpStatus,
      };
    }

    return {
      connected: true,
      message: `Successfully connected to Supabase database (${count ?? 0} workshops found).`,
      statusCode: httpStatus,
      tableCount: count ?? 0,
    };
  } catch (err: any) {
    return {
      connected: false,
      message: `Network/Fetch error: ${err.message || 'Unable to connect to Supabase.'}`,
    };
  }
};
