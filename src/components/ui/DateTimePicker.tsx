import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';
import {
  formatLocalDateTimeButton,
  getLocalTimeZoneBadge,
  LocalDateTimeParts,
} from '../../lib/examDateTime';
import {
  FIELD_ERROR_CLASS,
  FIELD_HELPER_CLASS,
  FIELD_LABEL_CLASS,
  getFieldControlClasses,
} from './formStyles';

export interface DateTimePickerProps {
  label?: string;
  value: LocalDateTimeParts;
  onChange: (next: LocalDateTimeParts) => void;
  minDate?: string; // YYYY-MM-DD (dates before this are disabled)
  error?: string;
  helperText?: string;
  placeholder?: string;
  disabled?: boolean;
}

const INTL_LOCALE_BY_LANG = {
  en: 'en-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  ml: 'ml-IN',
  hi: 'hi-IN',
} as const;

function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const DateTimePicker: React.FC<DateTimePickerProps> = ({
  label,
  value,
  onChange,
  minDate,
  error,
  helperText,
  placeholder,
  disabled = false,
}) => {
  const { language, t } = useLanguage();
  const locale = INTL_LOCALE_BY_LANG[language] || 'en-IN';
  const resolvedPlaceholder = placeholder || t('dateTime.placeholder');

  const localizedMonths = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { month: 'long' });
    return Array.from({ length: 12 }, (_, m) => fmt.format(new Date(2026, m, 1)));
  }, [locale]);

  const localizedWeekdays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    // 2026-03-01 is Sunday
    return Array.from({ length: 7 }, (_, d) => fmt.format(new Date(2026, 2, 1 + d)));
  }, [locale]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const todayYmd = toYmd(new Date());
  const effectiveMinDate = minDate ?? todayYmd;

  const initialCursor = useMemo(() => {
    if (value.date && /^\d{4}-\d{2}-\d{2}$/.test(value.date)) {
      const [y, m] = value.date.split('-').map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [value.date]);

  const [viewYear, setViewYear] = useState(initialCursor.year);
  const [viewMonth, setViewMonth] = useState(initialCursor.month);

  useEffect(() => {
    if (isOpen) {
      setViewYear(initialCursor.year);
      setViewMonth(initialCursor.month);
    }
  }, [isOpen, initialCursor]);

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [isOpen]);

  // Parse 24h HH:mm into 12h + AM/PM controls
  const currentTime = useMemo(() => {
    const [hhRaw, mmRaw] = (value.time24 || '09:00').split(':').map(Number);
    const h24 = Number.isFinite(hhRaw) ? hhRaw : 9;
    const m = Number.isFinite(mmRaw) ? mmRaw : 0;
    const meridiem: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return { h24, h12, m, meridiem };
  }, [value.time24]);

  const applyTime = (h12: number, minute: number, meridiem: 'AM' | 'PM') => {
    let h24 = h12 % 12;
    if (meridiem === 'PM') h24 += 12;
    const time24 = `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const targetDate = value.date || (effectiveMinDate >= todayYmd ? effectiveMinDate : todayYmd);
    onChange({ date: targetDate, time24 });
  };

  const handleSelectDate = (ymd: string) => {
    onChange({
      date: ymd,
      time24: value.time24 || '09:00',
    });
  };

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; ymd: string } | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        ymd: `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const tzBadge = useMemo(() => getLocalTimeZoneBadge(), []);
  const displayLabel = value.date ? formatLocalDateTimeButton(value.date, value.time24) : '';

  return (
    <div className="w-full space-y-1.5 relative" ref={containerRef}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label className={FIELD_LABEL_CLASS}>{label}</label>
          <span className="text-[10px] font-bold text-[#1b6b3a] dark:text-emerald-400">
            {tzBadge}
          </span>
        </div>
      )}

      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          className={cn(
            getFieldControlClasses(
              Boolean(error),
              'flex h-11 items-center justify-between gap-2 py-2.5 text-left pr-9'
            )
          )}
        >
          <span className="flex items-center gap-2 min-w-0 truncate">
            <CalendarIcon className="w-4 h-4 text-[#1b6b3a] dark:text-emerald-400 shrink-0" />
            <span
              className={
                displayLabel
                  ? 'truncate text-slate-800 dark:text-slate-100'
                  : 'truncate text-slate-400 font-normal'
              }
            >
              {displayLabel || resolvedPlaceholder}
            </span>
          </span>
        </button>

        {value.date && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ date: '', time24: '' });
            }}
            aria-label={t('dateTime.clearAria')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 p-0.5 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {error && <p className={FIELD_ERROR_CLASS}>{error}</p>}
      {!error && helperText && <p className={FIELD_HELPER_CLASS}>{helperText}</p>}

      {isOpen && (
        <div className="absolute left-0 right-0 sm:right-auto sm:w-80 mt-1.5 z-50 rounded-2xl border border-[#1b6b3a]/30 dark:border-emerald-700/60 bg-white dark:bg-slate-900 shadow-2xl p-4 space-y-3">
          {/* Month Header */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (viewMonth === 0) {
                  setViewMonth(11);
                  setViewYear((y) => y - 1);
                } else {
                  setViewMonth((m) => m - 1);
                }
              }}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              aria-label={t('dateTime.prevMonth')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
              {localizedMonths[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={() => {
                if (viewMonth === 11) {
                  setViewMonth(0);
                  setViewYear((y) => y + 1);
                } else {
                  setViewMonth((m) => m + 1);
                }
              }}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              aria-label={t('dateTime.nextMonth')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-slate-400">
            {localizedWeekdays.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell) return <div key={`blank-${idx}`} className="h-8" />;
              const isPast = Boolean(effectiveMinDate && cell.ymd < effectiveMinDate);
              const isSelected = value.date === cell.ymd;
              const isToday = cell.ymd === todayYmd;

              return (
                <button
                  key={cell.ymd}
                  type="button"
                  disabled={isPast}
                  onClick={() => handleSelectDate(cell.ymd)}
                  className={cn(
                    'h-8 w-full rounded-lg text-xs font-bold transition-all',
                    isSelected
                      ? 'bg-[#1b6b3a] text-white shadow-xs'
                      : isPast
                        ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                        : isToday
                          ? 'border border-[#1b6b3a]/60 text-[#1b6b3a] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Custom Time Picker Row */}
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#1b6b3a] dark:text-emerald-400" />
                {t('dateTime.timeLabel', { tz: tzBadge })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label={t('dateTime.hourAria')}
                value={currentTime.h12}
                onChange={(e) => applyTime(Number(e.target.value), currentTime.m, currentTime.meridiem)}
                className={getFieldControlClasses(false, 'h-9 px-2 py-1 text-center flex-1')}
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}
                  </option>
                ))}
              </select>

              <span className="font-bold text-slate-500">:</span>

              <select
                aria-label={t('dateTime.minuteAria')}
                value={currentTime.m}
                onChange={(e) => applyTime(currentTime.h12, Number(e.target.value), currentTime.meridiem)}
                className={getFieldControlClasses(false, 'h-9 px-2 py-1 text-center flex-1')}
              >
                {Array.from({ length: 12 }, (_, i) => i * 5).map((m) => (
                  <option key={m} value={m}>
                    {String(m).padStart(2, '0')}
                  </option>
                ))}
                {!Array.from({ length: 12 }, (_, i) => i * 5).includes(currentTime.m) && (
                  <option value={currentTime.m}>{String(currentTime.m).padStart(2, '0')}</option>
                )}
              </select>

              <div className="flex rounded-xl border border-[#1b6b3a]/40 dark:border-emerald-700/60 overflow-hidden shrink-0">
                {(['AM', 'PM'] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => applyTime(currentTime.h12, currentTime.m, period)}
                    className={cn(
                      'px-2.5 h-9 text-xs font-extrabold transition-colors',
                      currentTime.meridiem === period
                        ? 'bg-[#1b6b3a] text-white'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                onChange({ date: '', time24: '' });
                setIsOpen(false);
              }}
              className="text-xs font-bold text-slate-500 hover:text-rose-600"
            >
              {t('dateTime.clearBtn')}
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3.5 py-1.5 rounded-full bg-[#1b6b3a] hover:bg-[#14532d] text-white text-xs font-bold"
            >
              {t('dateTime.doneBtn')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
