import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { evaluateBatchItemLockState, formatBatchDateTime } from '../../lib/batchUtils';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export type CalendarViewMode = 'month' | 'week' | 'agenda';

export interface BatchCalendarEventItem {
  id: string;
  batch_id: string;
  kind: 'lesson' | 'live_class' | 'assignment' | 'exam' | string;
  title: string;
  opens_at: string;
  closes_at?: string | null;
  credits_max?: number;
  timezone?: string;
  batchName?: string;
  courseTitle?: string;
  completed?: boolean;
}

export interface BatchCalendarGridProps {
  events: BatchCalendarEventItem[];
  nowMs?: number;
  showLockState?: boolean;
  onSelectEvent?: (event: BatchCalendarEventItem) => void;
}

const TYPE_STYLES: Record<string, string> = {
  live_class: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700',
  lesson: 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700',
  assignment: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700',
  exam: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700',
};

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const BatchCalendarGrid: React.FC<BatchCalendarGridProps> = ({
  events,
  nowMs = Date.now(),
  showLockState = true,
  onSelectEvent,
}) => {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => {
    if (events.length > 0) {
      const first = new Date(events[0].opens_at);
      if (!Number.isNaN(first.getTime())) return first;
    }
    return new Date();
  });

  const eventsByDay = useMemo(() => {
    const map = new Map<string, BatchCalendarEventItem[]>();
    for (const ev of events) {
      const d = new Date(ev.opens_at);
      if (Number.isNaN(d.getTime())) continue;
      const key = toDateKey(d);
      const arr = map.get(key) || [];
      arr.push(ev);
      map.set(key, arr);
    }
    return map;
  }, [events]);

  const monthCells = useMemo(() => {
    const y = cursorDate.getFullYear();
    const m = cursorDate.getMonth();
    const firstOfMonth = new Date(y, m, 1);
    const startPad = firstOfMonth.getDay();
    const gridStart = new Date(y, m, 1 - startPad);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      return {
        date: d,
        key: toDateKey(d),
        inMonth: d.getMonth() === m,
      };
    });
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const d = new Date(cursorDate);
    const diffToSunday = d.getDay();
    const start = new Date(d);
    start.setDate(d.getDate() - diffToSunday);
    return Array.from({ length: 7 }, (_, i) => {
      const cell = new Date(start);
      cell.setDate(start.getDate() + i);
      return { date: cell, key: toDateKey(cell) };
    });
  }, [cursorDate]);

  const shiftCursor = (dir: -1 | 1) => {
    const next = new Date(cursorDate);
    if (viewMode === 'week') {
      next.setDate(next.getDate() + dir * 7);
    } else {
      next.setMonth(next.getMonth() + dir);
    }
    setCursorDate(next);
  };

  const renderStateBadge = (ev: BatchCalendarEventItem) => {
    if (!showLockState) return null;
    if (ev.completed) return <Badge variant="success">Completed</Badge>;
    const lock = evaluateBatchItemLockState({ kind: ev.kind, opens_at: ev.opens_at, closes_at: ev.closes_at }, nowMs);
    if (lock.state === 'locked') {
      return (
        <Badge variant="outline" className="gap-1">
          <Lock className="w-3 h-3" />
          <span>Opens in {lock.opensCountdown}</span>
        </Badge>
      );
    }
    if (lock.state === 'closed') return <Badge variant="outline">Closed</Badge>;
    return <Badge variant="success">Open</Badge>;
  };

  return (
    <Card className="p-4 sm:p-5 border-slate-200 dark:border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => shiftCursor(-1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white min-w-[140px] text-center">
            {cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={() => shiftCursor(1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Legend */}
          <div className="hidden md:flex items-center gap-2 text-[11px] font-bold mr-2">
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">Live Class</span>
            <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900">Lesson</span>
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">Assignment</span>
            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-900">Exam</span>
          </div>

          {(['month', 'week', 'agenda'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                viewMode === m
                  ? 'bg-[#1b6b3a] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'month' && (
        <div className="overflow-x-auto">
          <div className="min-w-[640px] grid grid-cols-7 gap-1 text-xs">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-center font-bold text-slate-400 py-1 uppercase text-[10px]">
                {d}
              </div>
            ))}
            {monthCells.map((cell) => {
              const dayEvents = eventsByDay.get(cell.key) || [];
              return (
                <div
                  key={cell.key}
                  className={`min-h-[86px] rounded-xl border p-1.5 space-y-1 ${
                    cell.inMonth
                      ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800/40 opacity-60'
                  }`}
                >
                  <div className="text-[11px] font-bold text-slate-500">{cell.date.getDate()}</div>
                  {dayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectEvent?.(ev)}
                      className={`w-full text-left px-1.5 py-0.5 rounded border text-[10px] font-bold truncate ${
                        TYPE_STYLES[ev.kind] || TYPE_STYLES.lesson
                      }`}
                      title={ev.title}
                    >
                      {ev.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2 text-xs">
          {weekDays.map((wd) => {
            const dayEvents = eventsByDay.get(wd.key) || [];
            return (
              <div
                key={wd.key}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 space-y-2 bg-white dark:bg-slate-900"
              >
                <div className="font-bold text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1">
                  {wd.date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                </div>
                {dayEvents.length === 0 ? (
                  <p className="text-[11px] text-slate-400">—</p>
                ) : (
                  dayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectEvent?.(ev)}
                      className={`w-full text-left p-2 rounded-lg border space-y-1 ${
                        TYPE_STYLES[ev.kind] || TYPE_STYLES.lesson
                      }`}
                    >
                      <span className="font-bold block leading-snug">{ev.title}</span>
                      <span className="text-[10px] opacity-80 block">
                        {formatBatchDateTime(ev.opens_at, ev.timezone || 'Asia/Kolkata')}
                      </span>
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'agenda' && (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {events.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No scheduled batch items yet.</p>
          ) : (
            events.map((ev) => (
              <div
                key={ev.id}
                onClick={() => onSelectEvent?.(ev)}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/30 px-2 rounded-lg"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold capitalize ${
                        TYPE_STYLES[ev.kind] || TYPE_STYLES.lesson
                      }`}
                    >
                      {ev.kind.replace('_', ' ')}
                    </span>
                    {ev.batchName && (
                      <span className="text-xs font-bold text-[#1b6b3a] dark:text-emerald-400">
                        {ev.courseTitle ? `${ev.courseTitle} · ` : ''}
                        {ev.batchName}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">{ev.title}</p>
                  <p className="text-xs text-slate-500">
                    {formatBatchDateTime(ev.opens_at, ev.timezone || 'Asia/Kolkata')}
                    {ev.closes_at ? ` → ${formatBatchDateTime(ev.closes_at, ev.timezone || 'Asia/Kolkata')}` : ''}
                  </p>
                </div>
                {renderStateBadge(ev)}
              </div>
            ))
          )}
        </div>
      )}
    </Card>
  );
};
