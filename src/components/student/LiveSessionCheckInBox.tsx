import React, { useState } from 'react';
import { KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { dataProvider } from '../../lib/dataProvider';
import { Attendance, LiveSession } from '../../types/database';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../ui/Button';

interface LiveSessionCheckInBoxProps {
  session: LiveSession;
  studentId: string;
  attendance?: Attendance;
  isLive: boolean;
  onCheckedIn: () => Promise<void> | void;
}

export const LiveSessionCheckInBox: React.FC<LiveSessionCheckInBoxProps> = ({
  session,
  studentId,
  attendance,
  isLive,
  onCheckedIn,
}) => {
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const requireCode = session.require_check_in_code ?? true;
  const alreadyVerified =
    attendance?.status === 'present' ||
    attendance?.status === 'late' ||
    attendance?.status === 'excused';

  const codeWindowActive = Boolean(
    session.code_expires_at && new Date(session.code_expires_at).getTime() > Date.now()
  );

  // Only show check-in box when code mode is enabled, not yet verified, and session is live / joined / code open
  if (!requireCode || alreadyVerified || (!isLive && !codeWindowActive && !attendance?.joined_at)) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.replace(/\s+/g, '');
    if (cleaned.length !== 6) {
      setFeedback({ type: 'error', text: t('student.checkIn.enterCodeError') });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    try {
      const res = await dataProvider.submitLiveSessionCheckIn(session.id, studentId, cleaned);
      setCode('');
      setFeedback({
        type: 'success',
        text:
          res.status === 'late'
            ? t('student.checkIn.confirmedLate')
            : t('student.checkIn.confirmedPresent'),
      });
      await onCheckedIn();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || t('student.checkIn.enterCodeError'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 max-w-md"
    >
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
        <KeyRound className="w-3.5 h-3.5 text-[#1b6b3a]" />
        <span>{t('student.checkIn.enterCodeTitle')}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
          placeholder="123456"
          className="w-32 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-mono font-black tracking-[0.2em] text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          isLoading={isSubmitting}
          disabled={code.length !== 6}
          className="bg-[#1b6b3a] hover:bg-[#14532d] text-white text-xs font-bold"
        >
          {t('student.checkIn.confirmBtn')}
        </Button>
      </div>
      {feedback && (
        <div
          className={`flex items-center gap-1.5 text-[11px] font-semibold ${
            feedback.type === 'success'
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </form>
  );
};
