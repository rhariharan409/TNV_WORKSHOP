import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, MoreHorizontal } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { cn } from '../../lib/utils';

export interface CourseNavTabItem {
  key: string;
  label: string;
  icon: React.ElementType;
  variant?: 'default' | 'accent';
}

interface CourseTabNavProps {
  items: CourseNavTabItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  trailingNode?: React.ReactNode;
  className?: string;
}

/**
 * Scrollbar-free course hub navigation bar.
 * Automatically measures available horizontal width and collapses any overflowing
 * items cleanly into a "More" popover menu so neither horizontal nor vertical scrollbars appear.
 */
export const CourseTabNav: React.FC<CourseTabNavProps> = ({
  items,
  activeKey,
  onSelect,
  trailingNode,
  className,
}) => {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const measureItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const moreMeasureRef = useRef<HTMLButtonElement>(null);
  const trailingRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [visibleCount, setVisibleCount] = useState<number>(items.length);
  const [moreOpen, setMoreOpen] = useState(false);

  const recomputeLayout = () => {
    const container = containerRef.current;
    if (!container) return;

    const totalWidth = container.clientWidth;
    if (totalWidth <= 0) return;

    const trailingWidth = trailingRef.current ? trailingRef.current.offsetWidth + 8 : 0;
    const moreBtnWidth = (moreMeasureRef.current?.offsetWidth || 96) + 8;
    const gap = 6;

    const itemWidths = items.map((_, i) => measureItemRefs.current[i]?.offsetWidth || 100);
    const allItemsWidth =
      itemWidths.reduce((sum, w) => sum + w, 0) + Math.max(0, items.length - 1) * gap;

    if (allItemsWidth + trailingWidth <= totalWidth) {
      setVisibleCount(items.length);
      return;
    }

    const availableForTabs = Math.max(0, totalWidth - trailingWidth - moreBtnWidth);
    let used = 0;
    let count = 0;
    for (let i = 0; i < itemWidths.length; i++) {
      const nextWidth = used + itemWidths[i] + (i > 0 ? gap : 0);
      if (nextWidth <= availableForTabs) {
        used = nextWidth;
        count++;
      } else {
        break;
      }
    }

    // Always keep at least 1 tab visible unless ultra-narrow (<180px)
    setVisibleCount(Math.max(1, Math.min(items.length, count)));
  };

  useLayoutEffect(() => {
    recomputeLayout();
  }, [items, activeKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', recomputeLayout);
      return () => window.removeEventListener('resize', recomputeLayout);
    }

    const observer = new ResizeObserver(() => {
      recomputeLayout();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    if (!moreOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [moreOpen]);

  const visibleItems = items.slice(0, visibleCount);
  const overflowItems = items.slice(visibleCount);
  const hasActiveInOverflow = overflowItems.some((item) => item.key === activeKey);

  const renderTabButton = (item: CourseNavTabItem, isOverflow = false) => {
    const Icon = item.icon;
    const isActive = activeKey === item.key;
    const isAccent = item.variant === 'accent';

    if (isOverflow) {
      return (
        <button
          key={item.key}
          type="button"
          onClick={() => {
            onSelect(item.key);
            setMoreOpen(false);
          }}
          className={cn(
            'w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors text-left',
            isActive
              ? 'bg-[#1b6b3a] text-white'
              : isAccent
                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          )}
        >
          <Icon className={cn('w-3.5 h-3.5 shrink-0', isActive ? 'text-white' : isAccent ? 'text-amber-500' : 'text-slate-500')} />
          <span className="whitespace-normal leading-snug text-left">{item.label}</span>
        </button>
      );
    }

    return (
      <button
        key={item.key}
        type="button"
        onClick={() => onSelect(item.key)}
        className={cn(
          'px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap',
          isActive
            ? 'bg-[#1b6b3a] text-white shadow-sm'
            : isAccent
              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50'
              : 'text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800'
        )}
      >
        <Icon className={cn('w-3.5 h-3.5 shrink-0', isActive ? 'text-white' : isAccent ? 'text-amber-500' : '')} />
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {/* Hidden off-screen measurer row (never affects layout or scrollbars) */}
      <div
        aria-hidden="true"
        className="invisible pointer-events-none fixed -top-[9999px] left-0 flex items-center gap-1.5"
      >
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={`m-${item.key}`}
              ref={(el) => {
                measureItemRefs.current[idx] = el;
              }}
              type="button"
              tabIndex={-1}
              className="px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 shrink-0 whitespace-nowrap border border-transparent"
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          ref={moreMeasureRef}
          type="button"
          tabIndex={-1}
          className="px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          <MoreHorizontal className="w-3.5 h-3.5" />
          <span>{t('shared.tabNav.more')}</span>
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {/* Visible Scrollbar-Free Tab Row */}
      <nav className="flex items-center gap-1.5 w-full" aria-label={t('shared.tabNav.ariaLabel')}>
        {visibleItems.map((item) => renderTabButton(item, false))}

        {overflowItems.length > 0 && (
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              className={cn(
                'px-3 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1 shrink-0 whitespace-nowrap border',
                hasActiveInOverflow
                  ? 'bg-[#1b6b3a] text-white border-[#1b6b3a] shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-[#1b6b3a]/35 hover:bg-slate-50 dark:hover:bg-slate-800'
              )}
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
              <span>{t('shared.tabNav.more')}</span>
              <span className="text-[10px] opacity-80">({overflowItems.length})</span>
              <ChevronDown className={cn('w-3 h-3 transition-transform', moreOpen ? 'rotate-180' : '')} />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 shadow-2xl z-50 space-y-1">
                {overflowItems.map((item) => renderTabButton(item, true))}
              </div>
            )}
          </div>
        )}

        {trailingNode && (
          <div ref={trailingRef} className="shrink-0 flex items-center">
            {trailingNode}
          </div>
        )}
      </nav>
    </div>
  );
};
