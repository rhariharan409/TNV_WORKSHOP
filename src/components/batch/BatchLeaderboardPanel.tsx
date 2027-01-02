import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Crown,
  EyeOff,
  Medal,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';
import { dataProvider } from '../../lib/dataProvider';
import type { BatchLeaderboardEntry } from '../../types/database';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export interface BatchLeaderboardPanelProps {
  batchId: string;
  batchName?: string;
}

export const BatchLeaderboardPanel: React.FC<BatchLeaderboardPanelProps> = ({
  batchId,
  batchName,
}) => {
  const [rows, setRows] = useState<BatchLeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    if (!batchId) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await dataProvider.getBatchLeaderboard(batchId);
      setRows(list);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load batch leaderboard.');
    } finally {
      setIsLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const hideNames = Boolean(rows[0]?.hide_names);
  const currentUserEntry = useMemo(
    () => rows.find((r) => r.is_current_user) || null,
    [rows]
  );
  const top3 = rows.slice(0, 3);

  const renderRankDelta = (row: BatchLeaderboardEntry) => {
    if (row.is_new_rank || row.rank_change === null) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
          New
        </span>
      );
    }
    if (row.rank_change > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
          <ArrowUpRight className="w-3 h-3" />
          {row.rank_change}
        </span>
      );
    }
    if (row.rank_change < 0) {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
          <ArrowDownRight className="w-3 h-3" />
          {Math.abs(row.rank_change)}
        </span>
      );
    }
    return <span className="text-[10px] font-bold text-slate-400">—</span>;
  };

  return (
    <Card className="p-6 border-slate-200 dark:border-slate-800 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>
              {batchName ? `${batchName} — Credits Leaderboard` : 'Batch Credits Leaderboard'}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Visible only to active members of this batch. Ranked by earned credits with weekly snapshot tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hideNames && (
            <Badge variant="outline" className="gap-1 text-[11px]">
              <EyeOff className="w-3 h-3" />
              <span>Initials only</span>
            </Badge>
          )}
          <Badge variant="brand" className="gap-1">
            <Users className="w-3 h-3" />
            <span>{rows.length} members</span>
          </Badge>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadLeaderboard}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : errorMsg ? (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      ) : rows.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          No batch leaderboard entries yet. Credits appear once classes or activities begin.
        </div>
      ) : (
        <>
          {currentUserEntry && (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-900 dark:text-emerald-200">
                Your Rank: #{currentUserEntry.rank} ({currentUserEntry.display_name})
              </span>
              <span className="font-extrabold text-[#1b6b3a] dark:text-emerald-400">
                {currentUserEntry.earned_credits} / {currentUserEntry.effective_max} credits •{' '}
                {currentUserEntry.attendance_percent}% attendance
              </span>
            </div>
          )}

          {/* Top 3 Podium Cards */}
          {top3.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {top3.map((entry) => {
                const isFirst = entry.rank === 1;
                return (
                  <div
                    key={`${entry.rank}-${entry.display_name}-${entry.initials}`}
                    className={`p-4 rounded-2xl border text-center space-y-1.5 ${
                      isFirst
                        ? 'border-amber-300 bg-amber-50/60 dark:border-amber-700 dark:bg-amber-950/20'
                        : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      {isFirst ? (
                        <Crown className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Medal className="w-4 h-4 text-slate-400" />
                      )}
                      <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                        #{entry.rank}
                      </span>
                      {renderRankDelta(entry)}
                    </div>
                    <div className="w-10 h-10 rounded-full mx-auto bg-[#1b6b3a] text-white font-black text-xs flex items-center justify-center">
                      {entry.initials}
                    </div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {entry.display_name}
                      {entry.is_current_user ? ' (You)' : ''}
                    </p>
                    <p className="text-xs font-bold text-[#1b6b3a] dark:text-emerald-400">
                      {entry.earned_credits} credits
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Ranking Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Earned Credits</th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3 text-right">Weekly Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((row) => (
                  <tr
                    key={`${row.rank}-${row.display_name}-${row.initials}`}
                    className={
                      row.is_current_user
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/30 font-bold'
                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                    }
                  >
                    <td className="px-4 py-3 font-black text-slate-900 dark:text-white">
                      #{row.rank}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                          {row.initials}
                        </span>
                        <span className="text-slate-900 dark:text-white">
                          {row.display_name}
                        </span>
                        {row.is_current_user && (
                          <Badge variant="success" className="text-[10px]">You</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-extrabold text-[#1b6b3a] dark:text-emerald-400">
                      {row.earned_credits} / {row.effective_max} cr
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {row.attendance_percent}%
                    </td>
                    <td className="px-4 py-3 text-right">{renderRankDelta(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
};
