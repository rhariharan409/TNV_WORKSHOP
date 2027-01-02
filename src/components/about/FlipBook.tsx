import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Logo } from '../common/Logo';
import { ORG_NAME, SITE_NAME } from '../../config/brand';

export interface FlipBookPage {
  id: string;
  heading: string;
  highlight: string;
  description?: string;
  isCover?: boolean;
  logoSrc?: string;
  logoAlt?: string;
  ctaLabel?: string;
  ctaTo?: string;
}

export interface FlipBookProps {
  pages: FlipBookPage[];
  autoTurnMs?: number;
  className?: string;
}

export const FlipBook: React.FC<FlipBookProps> = ({
  pages,
  autoTurnMs = 7000,
  className = '',
}) => {
  const { t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [flipActive, setFlipActive] = useState(false);
  const [fadeInActive, setFadeInActive] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const flipTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const totalPages = pages.length;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const clearAnimationTimers = useCallback(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => () => clearAnimationTimers(), [clearAnimationTimers]);

  const goToPage = useCallback(
    (targetIndex: number, dir?: 'next' | 'prev') => {
      if (totalPages <= 1) return;
      const normalized = ((targetIndex % totalPages) + totalPages) % totalPages;
      if (normalized === currentIndex) return;

      const resolvedDir =
        dir ?? (normalized > currentIndex || (currentIndex === totalPages - 1 && normalized === 0) ? 'next' : 'prev');

      clearAnimationTimers();

      if (prefersReducedMotion) {
        setOutgoingIndex(null);
        setFlipActive(false);
        setDirection(resolvedDir);
        setFadeInActive(false);
        setCurrentIndex(normalized);
        rafRef.current = window.requestAnimationFrame(() => {
          setFadeInActive(true);
        });
        return;
      }

      setOutgoingIndex(currentIndex);
      setDirection(resolvedDir);
      setCurrentIndex(normalized);
      setFlipActive(false);

      // Trigger CSS 3D rotation on next frame
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setFlipActive(true);
        });
      });

      flipTimerRef.current = window.setTimeout(() => {
        setOutgoingIndex(null);
        setFlipActive(false);
      }, 650);
    },
    [clearAnimationTimers, currentIndex, prefersReducedMotion, totalPages]
  );

  const handleNext = useCallback(() => {
    goToPage(currentIndex + 1, 'next');
  }, [currentIndex, goToPage]);

  const handlePrev = useCallback(() => {
    goToPage(currentIndex - 1, 'prev');
  }, [currentIndex, goToPage]);

  // Auto-turn every 7 seconds unless paused or reduced motion
  useEffect(() => {
    if (prefersReducedMotion || isPaused || totalPages <= 1) return;
    const interval = window.setInterval(() => {
      goToPage(currentIndex + 1, 'next');
    }, autoTurnMs);
    return () => window.clearInterval(interval);
  }, [autoTurnMs, currentIndex, goToPage, isPaused, prefersReducedMotion, totalPages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsPaused(true);
    const touch = e.touches[0];
    if (touch) {
      touchStartXRef.current = touch.clientX;
      touchStartYRef.current = touch.clientY;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (startX !== null && startY !== null && e.changedTouches[0]) {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) {
          handleNext();
        } else {
          handlePrev();
        }
      }
    }
    setIsPaused(false);
  };

  const handleBlurCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsPaused(false);
    }
  };

  const renderPageContent = (page: FlipBookPage, pageNumber: number) => {
    if (page.isCover) {
      return (
        <div className="relative h-full w-full flex flex-col items-center justify-center text-center px-6 py-8 bg-gradient-to-br from-[#1B6B3A] via-[#14532D] to-[#09351A] text-white select-none">
          {/* Subtle decorative border frame */}
          <div className="absolute inset-3.5 rounded-xl border border-[#F5C518]/35 pointer-events-none" />
          <div className="relative z-10 flex flex-col items-center gap-4 max-w-[260px]">
            {page.logoSrc && (
              <Logo
                variant="mark"
                size="lg"
                onDark
                alt={page.logoAlt || SITE_NAME}
              />
            )}
            <div className="space-y-1.5">
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F5C518]">
                {page.heading}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {page.highlight}
              </h2>
              {page.description && (
                <p className="text-sm font-semibold text-emerald-100/95 tracking-wide pt-1">
                  {page.description}
                </p>
              )}
            </div>
          </div>
          <span className="absolute bottom-4 right-5 text-[10px] font-bold uppercase tracking-widest text-[#F5C518]/80">
            Open Book →
          </span>
        </div>
      );
    }

    return (
      <div
        className="relative h-full w-full flex flex-col justify-between px-6 py-7 sm:px-8 sm:py-8 text-slate-900 select-none"
        style={{
          background:
            'linear-gradient(135deg, #FFFDF7 0%, #FAF5E8 55%, #F3ECD8 100%)',
        }}
      >
        {/* Subtle paper grain lines */}
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 27px, rgba(27, 107, 58, 0.06) 28px)',
          }}
        />

        {/* Top header tag */}
        <div className="relative z-10 flex items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#1B6B3A] text-[#F5C518] text-[11px] font-extrabold uppercase tracking-wider">
            {page.heading}
          </span>
          <span className="text-[11px] font-bold text-slate-500">
            0{pageNumber}
          </span>
        </div>

        {/* Center Highlight + Short Description */}
        <div className="relative z-10 my-auto py-3 space-y-3">
          <div className="text-3xl sm:text-4xl font-black tracking-tight text-[#14532D] leading-tight break-words">
            {page.highlight}
          </div>
          {page.description && (
            <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-slate-700">
              {page.description}
            </p>
          )}
          {page.ctaLabel && page.ctaTo && (
            <div className="pt-2">
              <Link
                to={page.ctaTo}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F5C518] hover:bg-[#E6B800] text-slate-950 font-extrabold text-sm shadow-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B3A]"
              >
                <span>{page.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>

        {/* Bottom Accent */}
        <div className="relative z-10 flex items-center justify-between pt-2 border-t border-amber-900/10 text-[11px] font-semibold text-slate-500">
          <span>{ORG_NAME}</span>
          <span className="text-[#1B6B3A] font-bold">{SITE_NAME.toLowerCase()}</span>
        </div>
      </div>
    );
  };

  const currentPageObj = pages[currentIndex];
  const outgoingPageObj = outgoingIndex !== null ? pages[outgoingIndex] : null;

  // Determine 3D layer setup:
  // Forward ('next'): outgoing sheet starts at 0deg and rotates to -180deg over the incoming base page.
  // Backward ('prev'): incoming sheet starts at -180deg and rotates to 0deg over the outgoing base page.
  const basePageIndex =
    outgoingPageObj !== null && !prefersReducedMotion && direction === 'prev'
      ? outgoingIndex!
      : currentIndex;
  const basePageObj = pages[basePageIndex];

  const turningPageIndex =
    outgoingPageObj !== null && !prefersReducedMotion
      ? direction === 'next'
        ? outgoingIndex!
        : currentIndex
      : null;
  const turningPageObj = turningPageIndex !== null ? pages[turningPageIndex] : null;

  const turningTransform =
    direction === 'next'
      ? flipActive
        ? 'rotateY(-180deg)'
        : 'rotateY(0deg)'
      : flipActive
      ? 'rotateY(0deg)'
      : 'rotateY(-180deg)';

  if (!currentPageObj) return null;

  return (
    <div
      className={`w-full flex flex-col items-center gap-4 ${className}`}
      role="region"
      aria-roledescription={t('book.ariaFlipbook')}
      aria-label={t('flipBook.ariaLabel')}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={handleBlurCapture}
    >
      {/* Book Row (Arrows flank book on sm+ screens) */}
      <div className="w-full flex items-center justify-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={handlePrev}
          aria-label={t('flipBook.prevPage')}
          className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-[#F5C518] text-white hover:text-slate-950 border border-white/25 transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {/* 3D Book Stage */}
        <div className="relative w-full max-w-[330px] sm:max-w-[370px] aspect-[3/4] sm:h-[430px] sm:aspect-auto">
          {/* Stacked Book Edge Depth (Right & Bottom illusion) */}
          <div
            aria-hidden="true"
            className="absolute inset-y-2 -right-2 left-3 rounded-r-2xl bg-[#E8DFC8] border border-amber-950/15 shadow-md"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-1 -right-1 left-2 rounded-r-2xl bg-[#F3ECD9] border border-amber-950/10"
          />

          {/* Bound Book Outer Frame */}
          <div
            className="relative w-full h-full rounded-l-md rounded-r-2xl shadow-[0_24px_48px_-12px_rgba(0,0,0,0.55)] overflow-hidden border border-black/20"
            style={{ perspective: '1400px' }}
          >
            {/* Left Book Spine */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-3.5 sm:w-4 z-30 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(6,33,17,0.72) 0%, rgba(20,83,45,0.28) 55%, rgba(0,0,0,0.08) 100%)',
                boxShadow: 'inset -1px 0 2px rgba(255,255,255,0.18)',
              }}
            />

            {/* Base Page Layer */}
            <div
              key={prefersReducedMotion ? `fade-${basePageObj.id}` : `base-${basePageObj.id}`}
              className={`absolute inset-0 pl-2.5 sm:pl-3 ${
                prefersReducedMotion
                  ? `transition-opacity duration-300 ${fadeInActive ? 'opacity-100' : 'opacity-0'}`
                  : ''
              }`}
            >
              {renderPageContent(basePageObj, basePageIndex + 1)}
            </div>

            {/* 3D Turning Page Layer */}
            {turningPageObj && turningPageIndex !== null && !prefersReducedMotion && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pl-2.5 sm:pl-3 z-20"
                style={{
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: turningTransform,
                  transition: 'transform 650ms cubic-bezier(0.645, 0.045, 0.355, 1)',
                  boxShadow: flipActive
                    ? '-12px 0 28px rgba(0,0,0,0.28)'
                    : '8px 0 20px rgba(0,0,0,0.18)',
                }}
              >
                {renderPageContent(turningPageObj, turningPageIndex + 1)}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleNext}
          aria-label={t('flipBook.nextPage')}
          className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-[#F5C518] text-white hover:text-slate-950 border border-white/25 transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Controls Below Book: Mobile Arrows + Dots + Page Indicator */}
      <div className="flex flex-col items-center gap-2.5 w-full">
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handlePrev}
            aria-label={t('flipBook.prevPage')}
            className="sm:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-[#F5C518] text-white hover:text-slate-950 border border-white/25 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Page Dots */}
          <div className="flex items-center gap-1.5" role="tablist" aria-label={t('flipBook.tablistLabel')}>
            {pages.map((p, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={t('flipBook.goToPage', { num: idx + 1 })}
                  onClick={() => goToPage(idx)}
                  className={`h-2.5 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    active
                      ? 'w-7 bg-[#F5C518]'
                      : 'w-2.5 bg-white/35 hover:bg-white/65'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label={t('flipBook.nextPage')}
            className="sm:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-[#F5C518] text-white hover:text-slate-950 border border-white/25 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs font-bold tracking-wide text-emerald-100/90" aria-live="polite">
          {t('flipBook.pageOf', { current: currentIndex + 1, total: totalPages })}
        </p>
      </div>
    </div>
  );
};
