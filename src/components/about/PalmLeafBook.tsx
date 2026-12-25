import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

const AUTO_TURN_MS = 4000;
const TURN_MS = 700;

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
  color: '#3a2208',
  textShadow: '0 1px 0 rgba(255, 242, 204, 0.45), 0 -0.5px 0 rgba(38, 20, 4, 0.2)',
};

const LEAF_BASE_STYLE: React.CSSProperties = {
  backgroundImage: [
    'radial-gradient(ellipse at 78% 24%, rgba(92, 52, 12, 0.14) 0%, transparent 52%)',
    'radial-gradient(ellipse at 26% 80%, rgba(84, 46, 10, 0.12) 0%, transparent 48%)',
    'radial-gradient(ellipse at 54% 48%, rgba(255, 238, 190, 0.18) 0%, transparent 65%)',
    'repeating-linear-gradient(1.1deg, transparent 0px, transparent 3px, rgba(88, 48, 12, 0.06) 3.5px, transparent 4px)',
    'repeating-linear-gradient(-0.6deg, transparent 0px, transparent 7px, rgba(120, 72, 20, 0.04) 7.5px, transparent 8px)',
    'linear-gradient(176deg, #e0bd74 0%, #d8b46a 32%, #cfa252 72%, #c99a4b 100%)',
  ].join(', '),
  borderRadius: '18px 26px 20px 28px / 10px 14px 12px 16px',
  boxShadow:
    'inset 0 0 18px rgba(72, 38, 8, 0.36), inset 0 1px 0 rgba(255, 244, 210, 0.45), 0 12px 24px -8px rgba(0, 0, 0, 0.45)',
};

export const PalmLeafBook: React.FC<PalmLeafBookProps> = ({ pages, className = '' }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [turnActive, setTurnActive] = useState(false);
  const [isTurning, setIsTurning] = useState(false);
  const [fadeOpacity, setFadeOpacity] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const turnTimerRef = useRef<number | null>(null);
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

  useEffect(() => () => clearTimers(), [clearTimers]);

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

  const justSwipedRef = useRef(false);

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (startX !== null && startY !== null && e.changedTouches[0]) {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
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
    setIsPaused(false);
  };

  const handleLeafTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (justSwipedRef.current) {
      justSwipedRef.current = false;
      return;
    }
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('a, button')) return;
    handleNext();
  };

  const handleBlurCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsPaused(false);
    }
  };

  const renderLeaf = (page: PalmLeafPage, leafNumber: number) => {
    const formattedNumber = String(leafNumber).padStart(2, '0');

    return (
      <div
        className="relative w-full h-full border border-[#7c4d16]/75 select-none overflow-hidden"
        style={LEAF_BASE_STYLE}
      >
        {/* Two punched holes near the left side */}
        <div
          aria-hidden="true"
          className="absolute left-[18px] sm:left-[24px] top-[27%] -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#072613] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9),0_1px_0_rgba(255,244,205,0.45)] border border-[#5d360c]/60 z-10"
        />
        <div
          aria-hidden="true"
          className="absolute left-[18px] sm:left-[24px] top-[73%] -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#072613] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9),0_1px_0_rgba(255,244,205,0.45)] border border-[#5d360c]/60 z-10"
        />

        {/* Ornamental inner manuscript border & engraved content */}
        <div className="relative z-10 h-full pl-11 sm:pl-14 pr-3 sm:pr-4 py-2.5 sm:py-3">
          <div className="h-full w-full rounded-[12px] border border-[#5a340b]/35 px-3 sm:px-5 py-2 sm:py-3 flex flex-col justify-between">
            {/* Top Row: Heading (left) + Leaf Number (right) */}
            <div className="flex items-center justify-between gap-2 border-b border-[#5a340b]/20 pb-1.5">
              <span
                className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider truncate"
                style={ENGRAVED_TEXT_STYLE}
              >
                {page.heading}
              </span>
              <span
                className="font-mono text-[11px] sm:text-xs font-extrabold shrink-0"
                style={ENGRAVED_TEXT_STYLE}
              >
                {formattedNumber}
              </span>
            </div>

            {/* Middle Content */}
            {page.isCover ? (
              <div className="my-auto flex items-center gap-3 sm:gap-4 py-1">
                {page.logoSrc && (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#fff8e7] p-1.5 border-2 border-[#5a340b]/50 shadow-sm shrink-0 flex items-center justify-center">
                    <img
                      src={page.logoSrc}
                      alt={page.logoAlt || 'TNV Workshop Logo'}
                      className="w-full h-full object-contain rounded-full"
                    />
                  </div>
                )}
                <div className="min-w-0 space-y-1">
                  <h2
                    className="font-display text-xl sm:text-2xl md:text-[28px] font-black tracking-tight leading-tight"
                    style={ENGRAVED_TEXT_STYLE}
                  >
                    {page.highlight}
                  </h2>
                  {page.description && (
                    <p
                      className="text-xs sm:text-sm font-bold tracking-wide"
                      style={ENGRAVED_TEXT_STYLE}
                    >
                      {page.description}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="my-auto space-y-1.5 py-1">
                <div
                  className="font-display text-xl sm:text-2xl md:text-[28px] font-black tracking-tight leading-tight break-words"
                  style={ENGRAVED_TEXT_STYLE}
                >
                  {page.highlight}
                </div>
                {page.description && (
                  <p
                    className="text-[11px] sm:text-[13px] leading-snug font-semibold"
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
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#F5C518] hover:bg-[#E6B800] text-[#261404] border border-[#5a340b]/45 font-extrabold text-xs sm:text-sm shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3a2208]"
                    >
                      <span>{page.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Row: Tamil Nadu Volunteers + tnv workshop */}
            <div className="flex items-center justify-between gap-2 border-t border-[#5a340b]/20 pt-1.5 text-[10px] sm:text-[11px] font-bold">
              <span className="truncate" style={ENGRAVED_TEXT_STYLE}>
                Tamil Nadu Volunteers
              </span>
              <span className="shrink-0 tracking-wide" style={ENGRAVED_TEXT_STYLE}>
                tnv workshop
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const currentPageObj = pages[currentIndex];
  const outgoingPageObj = outgoingIndex !== null ? pages[outgoingIndex] : null;

  if (!currentPageObj) return null;

  // Base static layer vs animated swinging layer:
  // Forward ('next'): base = incoming (currentIndex), swinging top = outgoing (outgoingIndex) rotates -18deg & fades out.
  // Backward ('prev'): base = outgoing (outgoingIndex), swinging top = incoming (currentIndex) starts at -18deg/0 opacity and swings back to 0deg/1.
  const baseIndex =
    outgoingPageObj !== null && !prefersReducedMotion && direction === 'prev'
      ? outgoingIndex!
      : currentIndex;
  const basePageObj = pages[baseIndex];

  const swingingIndex =
    outgoingPageObj !== null && !prefersReducedMotion
      ? direction === 'next'
        ? outgoingIndex!
        : currentIndex
      : null;
  const swingingPageObj = swingingIndex !== null ? pages[swingingIndex] : null;

  const isSwungOut =
    direction === 'next' ? turnActive : !turnActive;

  const swingingStyle: React.CSSProperties = {
    transformOrigin: '24px 50%',
    transform: isSwungOut
      ? 'rotate(-18deg) translate3d(-22px, -16px, 0)'
      : 'rotate(0deg) translate3d(0, 0, 0)',
    opacity: isSwungOut ? 0 : 1,
    transition: `transform ${TURN_MS}ms ease-in-out, opacity ${TURN_MS}ms ease-in-out`,
    willChange: 'transform, opacity',
  };

  return (
    <div
      className={`w-full flex flex-col items-center gap-4 focus:outline-none ${className}`}
      role="region"
      aria-roledescription="palm-leaf manuscript"
      aria-label="TNV Workshop palm-leaf manuscript"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={handleBlurCapture}
    >
      {/* Manuscript Bundle Stage */}
      <div className="relative w-full max-w-[330px] sm:max-w-[490px] lg:max-w-[500px] xl:max-w-[540px] pt-2 pb-4 pr-3">
        {/* Soft dark-wood / deep-green backdrop cushion shadow */}
        <div
          aria-hidden="true"
          className="absolute inset-x-2 top-4 bottom-1 rounded-[24px] bg-[#04180c]/75 blur-md"
        />

        <div
          className="relative w-full h-[242px] sm:h-[256px] md:h-[268px] cursor-pointer"
          onClick={handleLeafTap}
          title="Tap palm leaf to turn to the next page"
        >
          {/* 4 Stacked Underlying Leaf Edges */}
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[10px] translate-y-[9px] rotate-[1.2deg] border border-[#5f3a10]/70"
            style={{
              background: 'linear-gradient(176deg, #a67830 0%, #8f6222 100%)',
              borderRadius: '18px 26px 20px 28px / 10px 14px 12px 16px',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[7px] translate-y-[6px] rotate-[0.8deg] border border-[#684012]/70"
            style={{
              background: 'linear-gradient(176deg, #b58438 0%, #9f6f29 100%)',
              borderRadius: '18px 26px 20px 28px / 10px 14px 12px 16px',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[4px] translate-y-[3px] rotate-[0.4deg] border border-[#724715]/70"
            style={{
              background: 'linear-gradient(176deg, #c29244 0%, #b17f34 100%)',
              borderRadius: '18px 26px 20px 28px / 10px 14px 12px 16px',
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
            {/* Cord wrapping around left edge above top hole */}
            <path
              d="M14 58 C6 58, 6 72, 24 74"
              stroke="#C9A86A"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M14 58 C6 58, 6 72, 24 74"
              stroke="#EAD7AE"
              strokeWidth="2.5"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />

            {/* Main twisted cord running vertically between the two holes */}
            <path
              d="M24 72 C27 110, 21 155, 24 196"
              stroke="#B88E4A"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M24 72 C27 110, 21 155, 24 196"
              stroke="#EFE0BC"
              strokeWidth="2.5"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />

            {/* Cord wrapping into bottom hole */}
            <path
              d="M24 196 C8 198, 8 212, 22 214"
              stroke="#B88E4A"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M24 196 C8 198, 8 212, 22 214"
              stroke="#EAD7AE"
              strokeWidth="2.2"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />

            {/* Knot at bottom hole exit */}
            <ellipse cx="23" cy="214" rx="6.5" ry="5" fill="#D9BD82" stroke="#7A531E" strokeWidth="1.5" />
            <ellipse cx="23" cy="214" rx="3" ry="2.2" fill="#EFE0BC" />

            {/* Hanging tassel strands */}
            <path d="M21 219 Q17 238 14 256" stroke="#D9BD82" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M23 219 Q23 240 22 260" stroke="#EFE0BC" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M25 219 Q29 238 31 255" stroke="#C59E59" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Navigation Controls: Large Accessible Arrows, Dots & Page Indicator */}
      <div className="flex flex-col items-center gap-2.5 w-full">
        <div className="flex items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handlePrev}
            disabled={isTurning}
            aria-label="Previous leaf"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-[#F5C518] text-white hover:text-slate-950 border border-white/25 transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Page Dots */}
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Manuscript leaves">
            {pages.map((p, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Go to page ${idx + 1}`}
                  onClick={() => goToPage(idx)}
                  className={`h-2.5 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    active ? 'w-7 bg-[#F5C518]' : 'w-2.5 bg-white/35 hover:bg-white/65'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={isTurning}
            aria-label="Next leaf"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-[#F5C518] text-white hover:text-slate-950 border border-white/25 transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs font-bold tracking-wide text-emerald-100/90" aria-live="polite">
          Page {currentIndex + 1} of {totalPages}
        </p>
      </div>
    </div>
  );
};
