import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Logo } from '../common/Logo';
import {
  computePalmLeafDimensions,
  paginatePalmLeafPagesForMobile,
} from '../../lib/palmLeafMobileUtils';

const AUTO_TURN_MS = 4000;
const TURN_MS = 700;
const TOUCH_RESUME_DELAY_MS = 5500;

export interface PalmLeafPage {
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

export interface PalmLeafBookProps {
  pages: PalmLeafPage[];
  className?: string;
}

const ENGRAVED_TEXT_STYLE: React.CSSProperties = {
  color: 'var(--leaf-ink)',
};

const LEAF_BASE_STYLE: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(0deg, var(--leaf-vein) 0 1px, transparent 1px 7px), linear-gradient(100deg, var(--leaf-a), var(--leaf-b))',
  borderRadius: '16px',
  borderColor: 'var(--leaf-frame)',
  boxShadow:
    'inset 0 0 38px var(--leaf-edge), 0 18px 34px -8px rgba(6, 33, 17, 0.45)',
};

export const PalmLeafBook: React.FC<PalmLeafBookProps> = ({ pages, className = '' }) => {
  const { t } = useLanguage();
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [turnActive, setTurnActive] = useState(false);
  const [isTurning, setIsTurning] = useState(false);
  const [fadeOpacity, setFadeOpacity] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const turnTimerRef = useRef<number | null>(null);
  const resumeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const justSwipedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      setViewportWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const dims = useMemo(() => computePalmLeafDimensions(viewportWidth), [viewportWidth]);

  const displayedPages = useMemo(
    () => paginatePalmLeafPagesForMobile(pages, dims),
    [pages, dims]
  );

  const totalPages = displayedPages.length;

  useEffect(() => {
    setCurrentIndex((prev) => {
      if (totalPages <= 0) return 0;
      return prev >= totalPages ? 0 : prev;
    });
  }, [totalPages]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const clearTimers = useCallback(() => {
    if (turnTimerRef.current !== null) {
      window.clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const pauseBrieflyAfterInteraction = useCallback(() => {
    clearResumeTimer();
    setIsPaused(true);
    resumeTimerRef.current = window.setTimeout(() => {
      setIsPaused(false);
      resumeTimerRef.current = null;
    }, TOUCH_RESUME_DELAY_MS);
  }, [clearResumeTimer]);

  useEffect(() => {
    return () => {
      clearTimers();
      clearResumeTimer();
    };
  }, [clearTimers, clearResumeTimer]);

  const goToPage = useCallback(
    (targetIndex: number, dir?: 'next' | 'prev') => {
      if (totalPages <= 1 || isTurning) return;
      const normalized = ((targetIndex % totalPages) + totalPages) % totalPages;
      if (normalized === currentIndex) return;

      const resolvedDir =
        dir ??
        (normalized > currentIndex || (currentIndex === totalPages - 1 && normalized === 0)
          ? 'next'
          : 'prev');

      clearTimers();

      if (prefersReducedMotion) {
        setIsTurning(true);
        setOutgoingIndex(null);
        setFadeOpacity(0);
        setCurrentIndex(normalized);
        rafRef.current = window.requestAnimationFrame(() => {
          setFadeOpacity(1);
        });
        turnTimerRef.current = window.setTimeout(() => {
          setIsTurning(false);
        }, 260);
        return;
      }

      setIsTurning(true);
      setOutgoingIndex(currentIndex);
      setDirection(resolvedDir);
      setCurrentIndex(normalized);
      setTurnActive(false);

      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setTurnActive(true);
        });
      });

      turnTimerRef.current = window.setTimeout(() => {
        setOutgoingIndex(null);
        setTurnActive(false);
        setIsTurning(false);
      }, TURN_MS);
    },
    [clearTimers, currentIndex, isTurning, prefersReducedMotion, totalPages]
  );

  const handleNext = useCallback(() => {
    goToPage(currentIndex + 1, 'next');
  }, [currentIndex, goToPage]);

  const handlePrev = useCallback(() => {
    goToPage(currentIndex - 1, 'prev');
  }, [currentIndex, goToPage]);

  // Auto-turn every AUTO_TURN_MS unless paused, reduced-motion, or mid-turn
  useEffect(() => {
    if (prefersReducedMotion || isPaused || isTurning || totalPages <= 1) return;
    const interval = window.setInterval(() => {
      goToPage(currentIndex + 1, 'next');
    }, AUTO_TURN_MS);
    return () => window.clearInterval(interval);
  }, [currentIndex, goToPage, isPaused, isTurning, prefersReducedMotion, totalPages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      pauseBrieflyAfterInteraction();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      pauseBrieflyAfterInteraction();
      handlePrev();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    clearResumeTimer();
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
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
        justSwipedRef.current = true;
        window.setTimeout(() => {
          justSwipedRef.current = false;
        }, 300);
        if (dx < 0) {
          handleNext();
        } else {
          handlePrev();
        }
      }
    }

    // Keep auto-turn paused for a few seconds so user can read after touching/swiping
    pauseBrieflyAfterInteraction();
  };

  const handleTouchCancel = () => {
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    pauseBrieflyAfterInteraction();
  };

  const handleLeafTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (justSwipedRef.current) {
      justSwipedRef.current = false;
      return;
    }
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('a, button')) return;
    if (dims.isMobileOrTablet) {
      pauseBrieflyAfterInteraction();
    }
    handleNext();
  };

  const handleBlurCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      clearResumeTimer();
      setIsPaused(false);
    }
  };

  const renderLeaf = (page: PalmLeafPage, leafNumber: number) => {
    const formattedNumber = String(leafNumber).padStart(2, '0');

    return (
      <div
        className="relative w-full h-full border select-none overflow-hidden"
        style={LEAF_BASE_STYLE}
      >
        {/* Two punched holes near the left side */}
        <div
          aria-hidden="true"
          className="absolute left-[18px] sm:left-[24px] top-[27%] -translate-y-1/2 w-3.5 h-3.5 rounded-full border z-10"
          style={{
            backgroundColor: 'var(--leaf-hole)',
            borderColor: 'var(--leaf-frame)',
            boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.65)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute left-[18px] sm:left-[24px] top-[73%] -translate-y-1/2 w-3.5 h-3.5 rounded-full border z-10"
          style={{
            backgroundColor: 'var(--leaf-hole)',
            borderColor: 'var(--leaf-frame)',
            boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.65)',
          }}
        />

        {/* Inner manuscript border & high-contrast content */}
        <div className="relative z-10 h-full pl-11 sm:pl-14 pr-3 sm:pr-4 py-2.5 sm:py-3">
          <div
            className="h-full w-full rounded-xl border px-3 sm:px-5 py-2.5 sm:py-3 flex flex-col justify-between"
            style={{ borderColor: 'var(--leaf-frame)' }}
          >
            {/* Top Row: Heading (left) + Leaf Number (right) */}
            <div
              className="flex items-center justify-between gap-2 border-b pb-1.5"
              style={{ borderColor: 'var(--leaf-frame)' }}
            >
              <span
                className="text-sm font-semibold uppercase tracking-normal truncate"
                style={ENGRAVED_TEXT_STYLE}
              >
                {page.heading}
              </span>
              <span
                className="font-mono text-sm font-semibold shrink-0 tracking-normal"
                style={ENGRAVED_TEXT_STYLE}
              >
                {formattedNumber}
              </span>
            </div>

            {/* Middle Content */}
            {page.isCover ? (
              <div className="my-auto flex items-center gap-3 sm:gap-4 py-1">
                {page.logoSrc && (
                  <>
                    <Logo
                      variant="mark"
                      size="lg"
                      alt={page.logoAlt || 'Tamil Nadu Volunteers Logo'}
                      className="hidden sm:inline-flex"
                    />
                    <Logo
                      variant="mark"
                      size="md"
                      alt={page.logoAlt || 'Tamil Nadu Volunteers Logo'}
                      className="sm:hidden"
                    />
                  </>
                )}
                <div className="min-w-0 space-y-1">
                  <h2
                    className="font-sans text-lg sm:text-xl lg:text-2xl font-extrabold tracking-normal leading-tight break-words"
                    style={ENGRAVED_TEXT_STYLE}
                  >
                    {page.highlight}
                  </h2>
                  {page.description && (
                    <p
                      className="text-sm font-normal tracking-normal leading-snug break-words"
                      style={ENGRAVED_TEXT_STYLE}
                    >
                      {page.description}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="my-auto space-y-1.5 py-1 min-w-0">
                <div
                  className="font-sans text-lg sm:text-xl lg:text-2xl font-extrabold tracking-normal leading-tight break-words"
                  style={ENGRAVED_TEXT_STYLE}
                >
                  {page.highlight}
                </div>
                {page.description && (
                  <p
                    className="text-sm leading-snug font-normal tracking-normal break-words"
                    style={ENGRAVED_TEXT_STYLE}
                  >
                    {page.description}
                  </p>
                )}
                {page.ctaLabel && page.ctaTo && (
                  <div className="pt-1.5">
                    <Link
                      to={page.ctaTo}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 rounded-full bg-brand-yellow hover:bg-tnv-yellow-hover border font-bold text-sm shadow-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
                      style={{ color: 'var(--leaf-ink)', borderColor: 'var(--leaf-frame)' }}
                    >
                      <span>{page.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Row: Tamil Nadu Volunteers + Service & Learning */}
            <div
              className="flex items-center justify-between gap-2 border-t pt-1.5 text-sm font-semibold tracking-normal"
              style={{ borderColor: 'var(--leaf-frame)' }}
            >
              <span className="truncate" style={ENGRAVED_TEXT_STYLE}>
                {t('book.orgSubtitle')}
              </span>
              <span className="shrink-0 tracking-normal" style={ENGRAVED_TEXT_STYLE}>
                {t('book.learnServe')}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const currentPageObj = displayedPages[currentIndex];
  const outgoingPageObj = outgoingIndex !== null ? displayedPages[outgoingIndex] : null;

  if (!currentPageObj) return null;

  const baseIndex =
    outgoingPageObj !== null && !prefersReducedMotion && direction === 'prev'
      ? outgoingIndex!
      : currentIndex;
  const basePageObj = displayedPages[baseIndex];

  const swingingIndex =
    outgoingPageObj !== null && !prefersReducedMotion
      ? direction === 'next'
        ? outgoingIndex!
        : currentIndex
      : null;
  const swingingPageObj = swingingIndex !== null ? displayedPages[swingingIndex] : null;

  const isSwungOut = direction === 'next' ? turnActive : !turnActive;

  const swingingStyle: React.CSSProperties = {
    transformOrigin: '24px 50%',
    transform: isSwungOut
      ? 'rotate(-18deg) translate3d(-22px, -16px, 0)'
      : 'rotate(0deg) translate3d(0, 0, 0)',
    opacity: isSwungOut ? 0 : 1,
    transition: `transform ${TURN_MS}ms ease-in-out, opacity ${TURN_MS}ms ease-in-out`,
    willChange: 'transform, opacity',
  };

  const stageStyle: React.CSSProperties | undefined = dims.isMobileOrTablet
    ? { width: `${dims.stageWidth}px`, maxWidth: '100%' }
    : undefined;

  const bundleHeightStyle: React.CSSProperties = dims.isMobileOrTablet
    ? { height: `${dims.leafHeight}px`, touchAction: 'pan-y' }
    : { touchAction: 'pan-y' };

  return (
    <div
      className={`w-full flex flex-col items-center gap-4 focus:outline-none overflow-x-clip ${className}`}
      role="region"
      aria-roledescription={t('book.ariaManuscript')}
      aria-label={t('palmBook.ariaLabel')}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={handleBlurCapture}
    >
      {/* Manuscript Bundle Stage */}
      <div
        className="relative w-full lg:max-w-[520px] pt-1 pb-2 pr-3 mx-auto"
        style={stageStyle}
      >
        <div
          className="relative w-full lg:h-[280px] cursor-pointer"
          style={bundleHeightStyle}
          onClick={handleLeafTap}
          title={t('book.tapLeafTitle')}
        >
          {/* Underlying Stacked Leaf Edges */}
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[9px] translate-y-[8px] rotate-[1deg] border rounded-2xl"
            style={{
              backgroundColor: 'var(--leaf-stack-2)',
              borderColor: 'var(--leaf-frame)',
              boxShadow: '0 22px 42px -10px rgba(6, 33, 17, 0.5)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[6px] translate-y-[5px] rotate-[0.6deg] border rounded-2xl"
            style={{
              backgroundColor: 'var(--leaf-stack-2)',
              borderColor: 'var(--leaf-frame)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[3px] translate-y-[2.5px] rotate-[0.3deg] border rounded-2xl"
            style={{
              backgroundColor: 'var(--leaf-stack-1)',
              borderColor: 'var(--leaf-frame)',
            }}
          />

          {/* Base Visible Leaf */}
          <div
            className="absolute inset-0 z-10"
            style={
              prefersReducedMotion
                ? {
                    opacity: fadeOpacity,
                    transition: 'opacity 250ms ease-in-out',
                  }
                : undefined
            }
          >
            {renderLeaf(basePageObj, baseIndex + 1)}
          </div>

          {/* Swinging Top Leaf */}
          {swingingPageObj && swingingIndex !== null && !prefersReducedMotion && (
            <div className="absolute inset-0 z-20" style={swingingStyle}>
              {renderLeaf(swingingPageObj, swingingIndex + 1)}
            </div>
          )}

          {/* Fixed Twisted Binding Cord + Knot/Tassel (stays stationary across turns) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 64 268"
            className="pointer-events-none absolute left-0 -top-2 h-[calc(100%+26px)] w-12 sm:w-14 z-30 drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
            fill="none"
          >
            <path
              d="M14 58 C6 58, 6 72, 24 74"
              stroke="var(--leaf-cord)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M14 58 C6 58, 6 72, 24 74"
              stroke="var(--leaf-frame)"
              strokeWidth="2.2"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
            <path
              d="M24 72 C27 110, 21 155, 24 196"
              stroke="var(--leaf-cord)"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M24 72 C27 110, 21 155, 24 196"
              stroke="var(--leaf-frame)"
              strokeWidth="2.2"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />
            <path
              d="M24 196 C8 198, 8 212, 22 214"
              stroke="var(--leaf-cord)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M24 196 C8 198, 8 212, 22 214"
              stroke="var(--leaf-frame)"
              strokeWidth="2"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
            <ellipse cx="23" cy="214" rx="6.5" ry="5" fill="var(--leaf-cord)" stroke="var(--leaf-ink)" strokeWidth="1.5" />
            <ellipse cx="23" cy="214" rx="2.8" ry="2" fill="var(--leaf-frame)" />
            <path d="M21 219 Q17 238 14 256" stroke="var(--leaf-cord)" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M23 219 Q23 240 22 260" stroke="var(--leaf-cord)" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M25 219 Q29 238 31 255" stroke="var(--leaf-frame)" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Navigation Controls: High-Contrast Arrows (>= 44px) & Counter */}
      <div className="flex items-center justify-center gap-4 w-full pt-1">
        <button
          type="button"
          onClick={() => {
            if (dims.isMobileOrTablet) pauseBrieflyAfterInteraction();
            handlePrev();
          }}
          disabled={isTurning}
          aria-label={t('palmBook.prevLeaf')}
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/15 hover:bg-brand-yellow text-white hover:text-slate-950 border border-white/50 transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <p
          className="text-sm font-semibold tracking-normal text-white min-w-[3.5rem] text-center"
          aria-live="polite"
        >
          {currentIndex + 1} / {totalPages}
        </p>

        <button
          type="button"
          onClick={() => {
            if (dims.isMobileOrTablet) pauseBrieflyAfterInteraction();
            handleNext();
          }}
          disabled={isTurning}
          aria-label={t('palmBook.nextLeaf')}
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-white/15 hover:bg-brand-yellow text-white hover:text-slate-950 border border-white/50 transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
