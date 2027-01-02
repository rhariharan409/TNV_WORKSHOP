import React, { useState } from 'react';
import { KeyRound, Copy, Check } from 'lucide-react';
import { LiveSession } from '../../types/database';
import { dataProvider } from '../../lib/dataProvider';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { formatLiveSessionError } from '../../lib/liveSessionUtils';
import { Button } from '../ui/Button';

interface LiveSessionQuickCheckInProps {
  session: LiveSession;
  onSessionUpdated: (updated: Partial<LiveSession> & { id: string }) => void;
}

export const LiveSessionQuickCheckIn: React.FC<LiveSessionQuickCheckInProps> = ({
  session,
  onSessionUpdated,
}) => {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [isStarting, setIsStarting] = useState(false);
  const [copied, setCopied] = useState(false);

  const isCodeActive = Boolean(
    session.check_in_code &&
      session.code_expires_at &&
      new Date(session.code_expires_at).getTime() > Date.now()
  );

  const handleStart = async () => {
    setIsStarting(true);
    try {
      const res = await dataProvider.startSessionCheckIn(session.id, true);
      onSessionUpdated({
        id: session.id,
        check_in_code: res.check_in_code,
        code_expires_at: res.code_expires_at,
        require_check_in_code: res.require_check_in_code,
      });
      showToast(t('shared.checkIn.generatedToast', { code: res.check_in_code }), 'success');
    } catch (err: any) {
      showToast(formatLiveSessionError(err, t('shared.checkIn.generateError')), 'error', 6000);
    } finally {
      setIsStarting(false);
    }
  };

  const handleCopy = () => {
    if (!session.check_in_code) return;
    navigator.clipboard?.writeText(session.check_in_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="inline-flex items-center gap-2">
      {isCodeActive ? (
        <button
          type="button"
          onClick={handleCopy}
          title={t('shared.checkIn.copyTooltip')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700 text-xs font-mono font-black tracking-widest text-emerald-800 dark:text-emerald-200"
        >
          <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
          <span>{session.check_in_code}</span>
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3 opacity-70" />}
        </button>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="sm"
        isLoading={isStarting}
        onClick={handleStart}
        leftIcon={<KeyRound className="w-3.5 h-3.5 text-[#1b6b3a]" />}
      >
        {isCodeActive ? t('shared.checkIn.newCodeShort') : t('shared.checkIn.startCheckIn')}
      </Button>
    </div>
  );
};
