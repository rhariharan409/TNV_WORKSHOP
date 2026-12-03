import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  Copy,
  Check,
  Clock,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { LiveSession } from '../../types/database';
import { dataProvider } from '../../lib/dataProvider';
import { Button } from '../ui/Button';

interface LiveCheckInControlPanelProps {
  session: LiveSession;
  onSessionUpdated: (updated: Partial<LiveSession> & { id: string }) => void;
}

export const LiveCheckInControlPanel: React.FC<LiveCheckInControlPanelProps> = ({
  session,
  onSessionUpdated,
}) => {
  const [isStarting, setIsStarting] = useState(false);
  const [isTogglingMode, setIsTogglingMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const requireCode = session.require_check_in_code ?? true;
  const expiresMs = session.code_expires_at ? new Date(session.code_expires_at).getTime() : 0;
  const remainingSec = expiresMs > nowMs ? Math.ceil((expiresMs - nowMs) / 1000) : 0;
  const hasActiveCode = Boolean(session.check_in_code && remainingSec > 0);

  useEffect(() => {
    if (!hasActiveCode) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasActiveCode, session.code_expires_at]);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleStartCheckIn = async () => {
    setIsStarting(true);
    setErrorMsg(null);
    try {
      const res = await dataProvider.startSessionCheckIn(session.id, true);
      onSessionUpdated({
        id: session.id,
        check_in_code: res.check_in_code,
        code_expires_at: res.code_expires_at,
        require_check_in_code: res.require_check_in_code,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not start check-in');
    } finally {
      setIsStarting(false);
    }
  };

  const handleToggleRequireCode = async () => {
    setIsTogglingMode(true);
    setErrorMsg(null);
    try {
      const nextRequire = !requireCode;
      const res = await dataProvider.setSessionCheckInRequirement(session.id, nextRequire);
      onSessionUpdated({
        id: session.id,
        require_check_in_code: res.require_check_in_code,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not toggle check-in requirement');
    } finally {
      setIsTogglingMode(false);
    }
  };

  const handleCopy = () => {
    if (!session.check_in_code) return;
    navigator.clipboard?.writeText(session.check_in_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#1b6b3a]" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Live Session Check-In Automation
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                requireCode
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {requireCode ? '6-Digit Code Required' : 'Join-Click Auto Check-In'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {requireCode
              ? 'Generate a 6-digit code valid for 10 minutes and share it during class. Students who join within 15 min + enter the code are Present; after 15 min are Late.'
              : 'Check-in code is turned OFF. Clicking "Join Session" within the live window marks Present (or Late after 15 min) automatically.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isTogglingMode}
            onClick={handleToggleRequireCode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              requireCode
                ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{requireCode ? 'Switch Code Off (Join Clicks Only)' : 'Switch Code On'}</span>
          </button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isStarting}
            onClick={handleStartCheckIn}
            leftIcon={hasActiveCode ? <RefreshCw className="w-3.5 h-3.5" /> : <KeyRound className="w-3.5 h-3.5" />}
          >
            {hasActiveCode ? 'New 6-Digit Code' : 'Start Check-In'}
          </Button>
        </div>
      </div>

      {hasActiveCode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                Share This Check-In Code
              </span>
              <span className="text-2xl sm:text-3xl font-black tracking-[0.25em] text-emerald-900 dark:text-emerald-100 font-mono select-all">
                {session.check_in_code}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/60 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <Clock className="w-4 h-4" />
            <span>Expires in {formatCountdown(remainingSec)}</span>
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{errorMsg}</p>
      )}
    </div>
  );
};
