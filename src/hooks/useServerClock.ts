import { useCallback, useEffect, useRef, useState } from 'react';
import { dataProvider } from '../lib/dataProvider';
import { computeServerClockOffsetMs, getAdjustedServerNowMs } from '../lib/batchUtils';

const FIVE_MINUTES_MS = 5 * 60 * 1000;

export interface UseServerClockResult {
  /** Authoritative UTC Date derived from get_server_time() + local monotonic elapsed offset */
  serverNow: Date;
  /** Epoch ms aligned to Supabase server clock */
  serverNowMs: number;
  /** Signed offset (serverMs - deviceMs) */
  offsetMs: number;
  /** True once at least one server sync has succeeded */
  isSynced: boolean;
  /** True while actively fetching get_server_time() */
  isSyncing: boolean;
  /** Error message if the latest sync failed (fallback keeps previous offset or device clock) */
  lastSyncError: string | null;
  /** Manually trigger a fresh server-time sync */
  syncNow: () => Promise<void>;
}

/**
 * Syncs with Supabase `public.get_server_time()` on mount and every 5 minutes,
 * maintaining an offset from the device clock for all batch countdowns and lock UI.
 * RLS on Postgres remains the true access authority.
 */
export function useServerClock(tickIntervalMs = 1000): UseServerClockResult {
  const offsetRef = useRef<number>(0);
  const [offsetMs, setOffsetMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isSynced, setIsSynced] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);

  const syncNow = useCallback(async () => {
    setIsSyncing(true);
    const beforeMs = Date.now();
    try {
      const serverIso = await dataProvider.getServerTime();
      const afterMs = Date.now();
      const nextOffset = computeServerClockOffsetMs(serverIso, beforeMs, afterMs);
      offsetRef.current = nextOffset;
      setOffsetMs(nextOffset);
      setNowMs(getAdjustedServerNowMs(nextOffset, afterMs));
      setIsSynced(true);
      setLastSyncError(null);
    } catch (err: any) {
      setLastSyncError(err?.message || 'Unable to sync with server clock');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    void syncNow();
    const resyncTimer = setInterval(() => {
      void syncNow();
    }, FIVE_MINUTES_MS);
    return () => clearInterval(resyncTimer);
  }, [syncNow]);

  useEffect(() => {
    const safeTick = Math.max(250, tickIntervalMs);
    const tickTimer = setInterval(() => {
      setNowMs(getAdjustedServerNowMs(offsetRef.current, Date.now()));
    }, safeTick);
    return () => clearInterval(tickTimer);
  }, [tickIntervalMs]);

  return {
    serverNow: new Date(nowMs),
    serverNowMs: nowMs,
    offsetMs,
    isSynced,
    isSyncing,
    lastSyncError,
    syncNow,
  };
}
