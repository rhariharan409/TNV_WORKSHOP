import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Crown,
  Medal,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { dataProvider } from '../../lib/dataProvider';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { CourseLeaderboardEntry, OverallLeaderboardEntry } from '../../types/database';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ProgressBar } from '../ui/ProgressBar';

interface CourseLeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId?: string;
  courseTitle?: string;
  initialTab?: 'course' | 'overall';
  onEnroll?: () => void;
}

const RankDeltaBadge: React.FC<{ rankChange: number | null; isNew: boolean; newLabel: string }> = ({
  rankChange,
  isNew,
  newLabel,
}) => {
  if (isNew || rankChange === null) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
        {newLabel}
      </span>
    );
  }
  if (rankChange > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
        <ArrowUpRight className="w-3 h-3" />
        {rankChange}
      </span>
    );
  }
  if (rankChange < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
        <ArrowDownRight className="w-3 h-3" />
        {Math.abs(rankChange)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold text-slate-400">
      —
    </span>
  );
};

export const CourseLeaderboardModal: React.FC<CourseLeaderboardModalProps> = ({
  isOpen,
  onClose,
  courseId,
  courseTitle,
  initialTab = courseId ? 'course' : 'overall',
  onEnroll,
}) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { isStudent } = usePermissions();
  const [activeTab, setActiveTab] = useState<'course' | 'overall'>(initialTab);
  const [courseRows, setCourseRows] = useState<CourseLeaderboardEntry[]>([]);
  const [overallRows, setOverallRows] = useState<OverallLeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [podiumRisen, setPodiumRisen] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    setActiveTab(courseId ? initialTab : 'overall');
  }, [courseId, initialTab, isOpen]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setPodiumRisen(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    setErrorMsg(null);
    setPodiumRisen(false);

    const load = async () => {
      try {
        if (activeTab === 'course' && courseId) {
          const data = await dataProvider.getCourseLeaderboard(courseId);
          if (active) setCourseRows(data);
        } else {
          const data = await dataProvider.getOverallLeaderboard();
          if (active) setOverallRows(data);
        }
        if (active) {
          if (prefersReducedMotion) {
            setPodiumRisen(true);
          } else {
            window.requestAnimationFrame(() => setPodiumRisen(true));
          }
        }
      } catch (err: any) {
        if (active) setErrorMsg(err.message || 'Unable to load leaderboard.');
      } finally {
        if (active) setIsLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [isOpen, activeTab, courseId, prefersReducedMotion]);

  const activeList = activeTab === 'course' ? courseRows : overallRows;
  const callerIsEnrolled =
    activeTab === 'course' ? (courseRows[0]?.caller_is_enrolled ?? false) : true;

  // Top 3 slots for Olympic podium: [2nd left, 1st center, 3rd right]
  const top3 = activeList.slice(0, 3);
  const restRows = activeList.slice(3);

  const currentUserEntry = useMemo(
    () => activeList.find((r) => r.is_current_user) || null,
    [activeList]
  );

  // Check if current student is in top 3 (confetti-free highlight)
  const isCurrentUserTop3 = Boolean(currentUserEntry && currentUserEntry.rank <= 3);

  // Check if fewer than 3 learners have non-zero scores
  const scoredCount = useMemo(() => {
    if (activeTab === 'course') {
      return courseRows.filter((r) => r.score > 0).length;
    }
    return overallRows.filter((r) => r.courses_completed > 0 || r.avg_score > 0).length;
  }, [activeTab, courseRows, overallRows]);

  // One-line motivation nudge for current student on Course tab
  const nudgeText = useMemo(() => {
    if (!currentUserEntry || activeTab !== 'course') return null;
    const cu = currentUserEntry as CourseLeaderboardEntry;
    if (cu.rank === 1) {
      return t('shared.leaderboard.leadingCourse');
    }
    const nextHigher = [...courseRows]
      .filter((r) => r.rank < cu.rank)
      .sort((a, b) => a.score - b.score)[0];
    if (!nextHigher) return null;
    const diff = Math.max(0.1, Math.round((nextHigher.score - cu.score) * 10) / 10);
    const rounded = Number.isInteger(diff) ? diff : diff.toFixed(1);
    return t('shared.leaderboard.pointsToNext', { points: rounded, rank: nextHigher.rank });
  }, [activeTab, courseRows, currentUserEntry, t]);

  // Podium slot ordering: Left = 2nd, Center = 1st, Right = 3rd
  const podiumSlots = useMemo(() => {
    const first = top3[0] || null;
    const second = top3[1] || null;
    const third = top3[2] || null;
    if (top3.length === 1) return [{ entry: first, position: 1 as const }];
    if (top3.length === 2) {
      return [
        { entry: second, position: 2 as const },
        { entry: first, position: 1 as const },
      ];
    }
    return [
      { entry: second, position: 2 as const },
      { entry: first, position: 1 as const },
      { entry: third, position: 3 as const },
    ];
  }, [top3]);

  const handleEnrollAction = () => {
    onClose();
    if (onEnroll) {
      onEnroll();
    } else {
      navigate('/student/available-courses');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        activeTab === 'course'
          ? `${t('shared.leaderboard.courseTitle')}${courseTitle ? ` — ${courseTitle}` : ''}`
          : t('shared.leaderboard.overallTitle')
      }
      description={t('shared.leaderboard.privacyDesc')}
      maxWidth="3xl"
    >
      <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
        {/* Tabs: This Course vs Overall */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            {courseId && (
              <button
                type="button"
                onClick={() => setActiveTab('course')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'course'
                    ? 'bg-[#1b6b3a] text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{t('shared.leaderboard.tabCourse')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('overall')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'overall'
                  ? 'bg-[#1b6b3a] text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{t('shared.leaderboard.tabOverall')}</span>
            </button>
          </div>

          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {t('shared.leaderboard.learnersCount', { count: activeList.length })}
          </span>
        </div>

        {/* Yellow Banner for Non-Enrolled Students */}
        {activeTab === 'course' && isStudent && !isLoading && !callerIsEnrolled && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-bold text-amber-900 dark:text-amber-200">
              <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t('shared.leaderboard.enrolBanner')}</span>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleEnrollAction}
              className="bg-[#f5c518] hover:bg-[#e6b800] text-slate-950 font-extrabold shrink-0"
            >
              {t('shared.leaderboard.enrolBtn')}
            </Button>
          </div>
        )}

        {/* Confetti-free Congratulations Top-3 Highlight */}
        {isCurrentUserTop3 && !isLoading && (
          <div
            className={`p-3 rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 dark:from-amber-950/50 dark:via-slate-900 dark:to-emerald-950/50 border border-amber-300/80 dark:border-amber-700/70 flex items-center gap-2.5 text-xs font-bold text-amber-900 dark:text-amber-200 ${
              prefersReducedMotion ? '' : 'transition-opacity duration-500'
            }`}
          >
            <Crown className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              {t('shared.leaderboard.top3Congrats', { rank: currentUserEntry?.rank })}
            </span>
          </div>
        )}

        {errorMsg ? (
          <div className="p-6 text-center rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 font-semibold">
            {errorMsg}
          </div>
        ) : isLoading ? (
          <div className="space-y-4 py-6">
            <div className="grid grid-cols-3 gap-3 items-end h-44">
              <div className="h-28 rounded-t-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              <div className="h-40 rounded-t-2xl bg-slate-200 dark:bg-slate-700 animate-pulse" />
              <div className="h-24 rounded-t-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            </div>
            <div className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          </div>
        ) : activeList.length === 0 ? (
          <div className="p-10 text-center space-y-2 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {t('shared.leaderboard.emptyTitle')}
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {t('shared.leaderboard.emptyDesc')}
            </p>
          </div>
        ) : (
          <>
            {/* Friendly notice when fewer than 3 learners have scores */}
            {scoredCount < 3 && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 text-center">
                {t('shared.leaderboard.fewerThan3')}
              </div>
            )}

            {/* OLYMPIC STAIR-STEP PODIUM (Top 3) */}
            <div className="pt-4 pb-2 px-1">
              <div
                className={`grid gap-2.5 sm:gap-4 items-end ${
                  podiumSlots.length === 1
                    ? 'grid-cols-1 max-w-[200px] mx-auto'
                    : podiumSlots.length === 2
                    ? 'grid-cols-2 max-w-md mx-auto'
                    : 'grid-cols-3'
                }`}
              >
                {podiumSlots.map(({ entry, position }) => {
                  if (!entry) return null;
                  const isFirst = position === 1;
                  const isSecond = position === 2;

                  const blockHeight = isFirst
                    ? 'h-32 sm:h-36'
                    : isSecond
                    ? 'h-24 sm:h-28'
                    : 'h-20 sm:h-24';

                  const blockTheme = isFirst
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 dark:from-amber-500 dark:to-amber-700 text-slate-950 dark:text-white border-amber-400'
                    : isSecond
                    ? 'bg-gradient-to-b from-slate-200 to-slate-300 dark:from-slate-600 dark:to-slate-800 text-slate-900 dark:text-white border-slate-300 dark:border-slate-600'
                    : 'bg-gradient-to-b from-orange-200 to-amber-600/70 dark:from-orange-800/80 dark:to-amber-950 text-slate-900 dark:text-white border-orange-300 dark:border-orange-800';

                  const ringTheme = isFirst
                    ? 'bg-[#f5c518] text-slate-950 ring-4 ring-amber-300/60'
                    : isSecond
                    ? 'bg-slate-200 text-slate-900 ring-4 ring-slate-300/60 dark:bg-slate-700 dark:text-white'
                    : 'bg-orange-200 text-orange-950 ring-4 ring-orange-300/60 dark:bg-orange-900 dark:text-orange-100';

                  const metricLine =
                    activeTab === 'course'
                      ? `${(entry as CourseLeaderboardEntry).score}% • ${(entry as CourseLeaderboardEntry).grade_letter}`
                      : `${t('shared.leaderboard.completedCount', { count: (entry as OverallLeaderboardEntry).courses_completed })} • ${t('shared.leaderboard.avgPct', { pct: (entry as OverallLeaderboardEntry).avg_score })}`;

                  return (
                    <div
                      key={`${position}-${entry.display_name}`}
                      className={`flex flex-col items-center text-center ${
                        prefersReducedMotion
                          ? ''
                          : 'transition-all duration-500 ease-out'
                      } ${
                        podiumRisen || prefersReducedMotion
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-4'
                      }`}
                    >
                      {/* Crown on 1st */}
                      <div className="h-6 flex items-center justify-center">
                        {isFirst && <Crown className="w-6 h-6 text-amber-400 drop-shadow-sm" />}
                        {!isFirst && <Medal className="w-4 h-4 text-slate-400" />}
                      </div>

                      {/* Avatar Initials */}
                      <div
                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full font-black text-sm sm:text-base flex items-center justify-center shadow-md mb-2 ${ringTheme} ${
                          entry.is_current_user ? 'ring-[#1b6b3a] dark:ring-emerald-400' : ''
                        }`}
                      >
                        {entry.initials}
                      </div>

                      {/* Name + Score */}
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate max-w-full px-1">
                        {entry.display_name}
                      </p>
                      {entry.is_current_user && (
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#1b6b3a] dark:text-emerald-400">
                          {t('shared.leaderboard.youBadge')}
                        </span>
                      )}
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">
                        {metricLine}
                      </p>

                      {/* Podium Block */}
                      <div
                        className={`w-full ${blockHeight} rounded-t-2xl border-t-2 border-x shadow-inner flex flex-col items-center justify-center gap-1 px-2 ${blockTheme}`}
                      >
                        <span className="text-2xl sm:text-3xl font-black leading-none">
                          #{entry.rank}
                        </span>
                        <RankDeltaBadge
                          rankChange={entry.rank_change}
                          isNew={entry.is_new_rank}
                          newLabel={t('shared.leaderboard.newBadge')}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RANK 4 ONWARDS LIST */}
            {restRows.length > 0 && (
              <div className="space-y-2 pt-2">
                {restRows.map((row, idx) => {
                  const isSelf = row.is_current_user;
                  const courseRow = row as CourseLeaderboardEntry;
                  const overallRow = row as OverallLeaderboardEntry;

                  return (
                    <div
                      key={`${row.rank}-${row.display_name}-${idx}`}
                      className={`p-3 sm:p-3.5 rounded-2xl border transition-colors ${
                        isSelf
                          ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-700 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 text-center font-black text-sm text-slate-500 dark:text-slate-400 shrink-0">
                            #{row.rank}
                          </div>
                          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-black text-xs flex items-center justify-center shrink-0">
                            {row.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                {row.display_name}
                              </span>
                              {isSelf && (
                                <Badge variant="success" className="text-[10px]">
                                  {t('shared.leaderboard.youBadge')}
                                </Badge>
                              )}
                              <RankDeltaBadge
                                rankChange={row.rank_change}
                                isNew={row.is_new_rank}
                                newLabel={t('shared.leaderboard.newBadge')}
                              />
                            </div>
                            {isSelf && nudgeText && (
                              <p className="text-[11px] font-semibold text-[#1b6b3a] dark:text-emerald-400 mt-0.5">
                                {nudgeText}
                              </p>
                            )}
                          </div>
                        </div>

                        {activeTab === 'course' ? (
                          <div className="flex items-center gap-3 sm:w-64 shrink-0">
                            <div className="flex-1 min-w-[90px]">
                              <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                                <span>{t('shared.leaderboard.progress')}</span>
                                <span>{Math.round(courseRow.progress_percentage)}%</span>
                              </div>
                              <ProgressBar value={courseRow.progress_percentage} size="sm" />
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xs font-black text-slate-900 dark:text-white block">
                                {courseRow.score}%
                              </span>
                              <Badge variant="brand" className="text-[10px]">
                                {courseRow.grade_letter}
                              </Badge>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 shrink-0 text-xs">
                            <Badge variant="success">
                              {t('shared.leaderboard.completedCount', { count: overallRow.courses_completed })}
                            </Badge>
                            <span className="font-black text-slate-900 dark:text-white">
                              {t('shared.leaderboard.avgPct', { pct: overallRow.avg_score })}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pinned "You" summary bar when student is outside top 6 */}
            {currentUserEntry && currentUserEntry.rank > 6 && (
              <div className="sticky bottom-0 z-10 p-3.5 rounded-2xl bg-[#1b6b3a] text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-[#f5c518] text-slate-950 font-black">
                    {t('shared.leaderboard.yourRank', { rank: currentUserEntry.rank })}
                  </span>
                  <span className="font-bold">{currentUserEntry.display_name}</span>
                  {nudgeText && (
                    <span className="text-emerald-100 hidden sm:inline">• {nudgeText}</span>
                  )}
                </div>
                <span className="font-extrabold">
                  {activeTab === 'course'
                    ? `${(currentUserEntry as CourseLeaderboardEntry).score}% (${(currentUserEntry as CourseLeaderboardEntry).grade_letter})`
                    : `${t('shared.leaderboard.completedCount', { count: (currentUserEntry as OverallLeaderboardEntry).courses_completed })} • ${t('shared.leaderboard.avgPct', { pct: (currentUserEntry as OverallLeaderboardEntry).avg_score })}`}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};
