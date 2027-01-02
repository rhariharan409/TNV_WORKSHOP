import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, Pause, Play } from 'lucide-react';
import { SessionProgress } from '../../types/database';
import { dataProvider } from '../../lib/dataProvider';
import { parseGoogleDriveLink } from '../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../ui/Card';

interface RecordedSessionVideoPlayerProps {
  studentId?: string;
  sessionId: string;
  videoUrl: string;
  videoTitle: string;
  durationMinutes?: number;
  existingProgress?: SessionProgress | null;
  onProgressSynced?: (updated: SessionProgress) => void;
}

const DIRECT_VIDEO_REGEX = /\.(mp4|webm|ogg|m4v)(\?.*)?$/i;

export const RecordedSessionVideoPlayer: React.FC<RecordedSessionVideoPlayerProps> = ({
  studentId,
  sessionId,
  videoUrl,
  videoTitle,
  durationMinutes = 45,
  existingProgress,
  onProgressSynced,
}) => {
  const { t } = useLanguage();
  const isDirectVideo = useMemo(() => DIRECT_VIDEO_REGEX.test(videoUrl), [videoUrl]);
  const initialDuration = Math.max(60, Math.round((durationMinutes || 45) * 60));

  const [durationSeconds, setDurationSeconds] = useState<number>(
    existingProgress?.duration_seconds && existingProgress.duration_seconds > 0
      ? existingProgress.duration_seconds
      : initialDuration
  );
  const [watchSeconds, setWatchSeconds] = useState<number>(
    Number(existingProgress?.watch_seconds || 0)
  );
  const [isCompleted, setIsCompleted] = useState<boolean>(Boolean(existingProgress?.is_completed));
  const [isTrackingPaused, setIsTrackingPaused] = useState(false);

  const watchRef = useRef<number>(Number(existingProgress?.watch_seconds || 0));
  const durationRef = useRef<number>(durationSeconds);
  const completedRef = useRef<boolean>(Boolean(existingProgress?.is_completed));
  const lastSavedWatchRef = useRef<number>(Number(existingProgress?.watch_seconds || 0));

  // Sync local state if switching sessions
  useEffect(() => {
    const startWatch = Number(existingProgress?.watch_seconds || 0);
    const startDur =
      existingProgress?.duration_seconds && existingProgress.duration_seconds > 0
        ? existingProgress.duration_seconds
        : initialDuration;
    const done = Boolean(existingProgress?.is_completed);

    watchRef.current = startWatch;
    durationRef.current = startDur;
    completedRef.current = done;
    lastSavedWatchRef.current = startWatch;

    setWatchSeconds(startWatch);
    setDurationSeconds(startDur);
    setIsCompleted(done);
    setIsTrackingPaused(false);
  }, [sessionId, videoUrl, existingProgress?.is_completed, existingProgress?.watch_seconds, existingProgress?.duration_seconds, initialDuration]);

  const persistProgress = async (force = false) => {
    if (!studentId || !sessionId) return;
    const currentWatch = watchRef.current;
    const currentDur = Math.max(60, durationRef.current);
    const pct = currentWatch / currentDur;

    if (!force && Math.abs(currentWatch - lastSavedWatchRef.current) < 10 && !(pct >= 0.8 && !completedRef.current)) {
      return;
    }

    lastSavedWatchRef.current = currentWatch;
    try {
      const updated = await dataProvider.updateSessionWatchProgress(
        studentId,
        sessionId,
        currentWatch,
        currentDur,
        0.8
      );
      if (updated) {
        if (updated.is_completed) {
          completedRef.current = true;
          setIsCompleted(true);
        }
        onProgressSynced?.(updated);
      }
    } catch (err) {
      console.warn('Watch progress sync skipped:', err);
    }
  };

  // For embedded players (Google Drive / YouTube iframes), track active visible time
  useEffect(() => {
    if (isDirectVideo || !studentId || isTrackingPaused) return;

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }

      const next = Math.min(durationRef.current, watchRef.current + 1);
      watchRef.current = next;
      setWatchSeconds(next);

      const crossedThreshold = next / Math.max(1, durationRef.current) >= 0.8 && !completedRef.current;
      if (crossedThreshold || next - lastSavedWatchRef.current >= 15) {
        persistProgress(crossedThreshold);
      }
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [isDirectVideo, studentId, sessionId, isTrackingPaused]);

  // Save accumulated time when leaving session
  useEffect(() => {
    return () => {
      if (watchRef.current > lastSavedWatchRef.current) {
        persistProgress(true);
      }
    };
  }, [sessionId]);

  const handleNativeVideoTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const el = e.currentTarget;
    if (el.duration && Number.isFinite(el.duration) && el.duration > 5) {
      const exactDur = Math.round(el.duration);
      if (Math.abs(exactDur - durationRef.current) > 2) {
        durationRef.current = exactDur;
        setDurationSeconds(exactDur);
      }
    }

    const currentPos = Math.round(el.currentTime);
    if (currentPos > watchRef.current) {
      watchRef.current = currentPos;
      setWatchSeconds(currentPos);
      const crossedThreshold =
        currentPos / Math.max(1, durationRef.current) >= 0.8 && !completedRef.current;
      if (crossedThreshold || currentPos - lastSavedWatchRef.current >= 15) {
        persistProgress(crossedThreshold);
      }
    }
  };

  const pct = Math.min(100, Math.round((watchSeconds / Math.max(1, durationSeconds)) * 100));
  const watchedMins = Math.floor(watchSeconds / 60);
  const totalMins = Math.max(1, Math.round(durationSeconds / 60));

  return (
    <Card className="overflow-hidden border-slate-200 dark:border-slate-800 shadow-xl bg-white dark:bg-slate-900 rounded-2xl">
      <div className="relative aspect-video w-full bg-black flex items-center justify-center min-h-[200px] sm:min-h-[340px] lg:min-h-[580px] xl:min-h-[660px]">
        {isDirectVideo ? (
          <video
            key={videoUrl}
            src={videoUrl}
            controls
            onTimeUpdate={handleNativeVideoTimeUpdate}
            onEnded={() => {
              watchRef.current = durationRef.current;
              setWatchSeconds(durationRef.current);
              persistProgress(true);
            }}
            className="w-full h-full object-contain"
          />
        ) : (
          <iframe
            key={videoUrl}
            src={parseGoogleDriveLink(videoUrl).embedUrl || videoUrl}
            className="w-full h-full border-0"
            allow="autoplay; encrypted-media; fullscreen"
            allowFullScreen
            title={videoTitle}
          />
        )}
      </div>

      {/* Watch Time & 80% Auto-Completion Bar */}
      <div className="px-4 sm:px-5 pt-3 pb-2 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            {isCompleted || pct >= 80 ? (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('student.video.watchedAutoComplete', { pct })}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300">
                <Clock className="w-3.5 h-3.5 text-[#1b6b3a]" />
                <span>
                  {t('student.video.watchProgress', { pct, watched: watchedMins, total: totalMins })}
                </span>
              </span>
            )}
          </div>

          {!isDirectVideo && !isCompleted && (
            <button
              type="button"
              onClick={() => setIsTrackingPaused((p) => !p)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
            >
              {isTrackingPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{isTrackingPaused ? t('student.video.resumeTimer') : t('student.video.pauseTimer')}</span>
            </button>
          )}
        </div>

        <div className="sp-progress-track w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden relative">
          <div
            className={`sp-progress-fill h-full ${
              isCompleted || pct >= 80 ? 'bg-emerald-600' : 'bg-[#1b6b3a]'
            }`}
            style={{ width: `${pct}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-amber-500/80"
            style={{ left: '80%' }}
            title="80%"
          />
        </div>
      </div>

      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
            {videoTitle}
          </h3>
          <p className="text-xs text-slate-400">
            {t('student.video.streamingInside')}
          </p>
        </div>
        <a
          href={videoUrl.replace('/preview', '/view')}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:underline"
        >
          <span>{t('student.video.openDrive')}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </Card>
  );
};
