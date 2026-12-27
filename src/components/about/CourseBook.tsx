import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Users,
} from 'lucide-react';
import type { Course, CourseBookModuleSummary } from '../../types/database';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { localizeCourse, localizeModule } from '../../lib/localization';
import { formatCourseDurationDisplay } from '../../lib/courseUtils';
import {
  deriveCourseOutcomes,
  formatCourseBookLevel,
  getCourseBookEnrollAction,
  MAX_COURSE_BOOK_SPREADS,
  sortCoursesForBook,
  truncateWords,
} from '../../lib/courseBookUtils';
import { Button } from '../ui/Button';

export interface CourseBookProps {
  courses: Course[];
  modulesByCourse: Record<string, CourseBookModuleSummary[]>;
  isLoading?: boolean;
}

interface TocChunk {
  chunkIndex: number;
  startOffset: number;
  items: Course[];
}

type BookUnit =
  | { kind: 'empty' }
  | { kind: 'intro-only' }
  | { kind: 'toc-spread'; tocChunk: TocChunk; isContinued: boolean }
  | { kind: 'toc-single'; tocChunk: TocChunk; isContinued: boolean }
  | { kind: 'course-spread'; course: Course; courseIndex: number }
  | { kind: 'course-left'; course: Course; courseIndex: number }
  | { kind: 'course-right'; course: Course; courseIndex: number }
  | { kind: 'more' };

function getInitials(name: string): string {
  const parts = String(name || 'T').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  }
  return (parts[0]?.charAt(0) || 'T').toUpperCase();
}

export const CourseBook: React.FC<CourseBookProps> = ({
  courses,
  modulesByCourse,
  isLoading = false,
}) => {
  const { isAuthenticated, role, user } = useAuth();
  const { language, t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobileSinglePage, setIsMobileSinglePage] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isTurning, setIsTurning] = useState(false);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const turnTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mobileMq = window.matchMedia('(max-width: 767px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMobile = () => setIsMobileSinglePage(mobileMq.matches);
    const syncMotion = () => setPrefersReducedMotion(motionMq.matches);
    syncMobile();
    syncMotion();
    mobileMq.addEventListener('change', syncMobile);
    motionMq.addEventListener('change', syncMotion);
    return () => {
      mobileMq.removeEventListener('change', syncMobile);
      motionMq.removeEventListener('change', syncMotion);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (turnTimerRef.current !== null) {
        window.clearTimeout(turnTimerRef.current);
      }
    };
  }, []);

  const { featuredCourses, allSorted } = useMemo(
    () => sortCoursesForBook(courses, MAX_COURSE_BOOK_SPREADS, modulesByCourse),
    [courses, modulesByCourse]
  );

  const entriesPerIndexPage = isMobileSinglePage ? 6 : 8;

  const tocChunks: TocChunk[] = useMemo(() => {
    if (featuredCourses.length === 0) return [];
    const chunks: TocChunk[] = [];
    for (let i = 0; i < featuredCourses.length; i += entriesPerIndexPage) {
      chunks.push({
        chunkIndex: chunks.length,
        startOffset: i,
        items: featuredCourses.slice(i, i + entriesPerIndexPage),
      });
    }
    return chunks;
  }, [featuredCourses, entriesPerIndexPage]);

  const units: BookUnit[] = useMemo(() => {
    if (featuredCourses.length === 0) {
      return [{ kind: 'empty' }];
    }

    const list: BookUnit[] = [];

    if (isMobileSinglePage) {
      list.push({ kind: 'intro-only' });
      tocChunks.forEach((tocChunk, idx) => {
        list.push({ kind: 'toc-single', tocChunk, isContinued: idx > 0 });
      });
      featuredCourses.forEach((course, idx) => {
        list.push({ kind: 'course-left', course, courseIndex: idx });
        list.push({ kind: 'course-right', course, courseIndex: idx });
      });
    } else {
      tocChunks.forEach((tocChunk, idx) => {
        list.push({ kind: 'toc-spread', tocChunk, isContinued: idx > 0 });
      });
      featuredCourses.forEach((course, idx) => {
        list.push({ kind: 'course-spread', course, courseIndex: idx });
      });
    }

    list.push({ kind: 'more' });
    return list;
  }, [featuredCourses, isMobileSinglePage, tocChunks]);

  const totalViews = units.length;

  useEffect(() => {
    if (activeIndex >= totalViews) {
      setActiveIndex(Math.max(0, totalViews - 1));
    }
  }, [activeIndex, totalViews]);

  const goToView = useCallback(
    (nextIdx: number) => {
      if (totalViews <= 1) return;
      const clamped = Math.max(0, Math.min(totalViews - 1, nextIdx));
      if (clamped === activeIndex) return;

      if (turnTimerRef.current !== null) {
        window.clearTimeout(turnTimerRef.current);
        turnTimerRef.current = null;
      }

      if (!prefersReducedMotion) {
        setIsTurning(true);
        turnTimerRef.current = window.setTimeout(() => {
          setIsTurning(false);
        }, 200);
      }
      setActiveIndex(clamped);
    },
    [activeIndex, prefersReducedMotion, totalViews]
  );

  const handlePrev = useCallback(() => {
    goToView(activeIndex - 1);
  }, [activeIndex, goToView]);

  const handleNext = useCallback(() => {
    goToView(activeIndex + 1);
  }, [activeIndex, goToView]);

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
        if (dx < 0) handleNext();
        else handlePrev();
      }
    }
  };

  const getCourseJumpIndex = (courseIdx: number) =>
    isMobileSinglePage
      ? 1 + tocChunks.length + courseIdx * 2
      : tocChunks.length + courseIdx;

  const getCourseDisplayPageNumber = (courseIdx: number) =>
    getCourseJumpIndex(courseIdx) + 1;

  const renderPageHeader = (title: string, tag: string) => (
    <div className="flex items-start justify-between gap-3 pb-3 border-b-2 border-[#1b6b3a]">
      <h3 className="font-sans text-[21px] font-extrabold text-[#0f3d22] leading-snug tracking-normal">
        {title}
      </h3>
      <span className="shrink-0 text-xs font-bold uppercase tracking-[0.14em] text-[#1b6b3a] pt-1">
        {tag}
      </span>
    </div>
  );

  const renderOpeningBrandLeftPage = () => (
    <div className="relative bg-[#fffaf0] text-slate-900 p-6 sm:p-8 flex flex-col items-center justify-center text-center min-h-[460px] md:min-h-[540px]">
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#e3d5b7]/55 to-transparent"
      />
      <div className="relative z-10 flex flex-col items-center gap-4 max-w-sm">
        <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-white p-3 border-2 border-[#f5c518] ring-4 ring-[#1b6b3a]/15 shadow-sm flex items-center justify-center">
          <img
            src="/tnv-logo.png"
            alt="Tamil Nadu Volunteers Logo"
            className="w-full h-full object-contain rounded-full"
          />
        </div>

        <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#fff6d6] border border-[#f5c518]/75 text-xs font-extrabold uppercase tracking-[0.18em] text-[#14532d]">
          {t('book.exploreCourses')}
        </span>

        <h3 className="font-sans text-2xl sm:text-3xl font-extrabold text-[#0f3d22] tracking-normal">
          TNV Workshop
        </h3>

        <div className="pt-1 space-y-1.5">
          <p className="text-base font-bold text-[#14532d] tracking-normal">
            {t('book.tagline')}
          </p>
          <p className="text-sm text-slate-800 leading-relaxed tracking-normal max-w-xs mx-auto">
            {t('book.intro')}
          </p>
        </div>
      </div>
    </div>
  );

  const renderContinuedIndexLeftPage = () => (
    <div className="hidden md:flex relative bg-[#fffaf0] text-slate-900 p-7 flex-col justify-between min-h-[540px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#e3d5b7]/55 to-transparent"
      />
      <div className="relative z-10 space-y-4">
        {renderPageHeader('Popular Courses', 'CATALOG')}
        <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed tracking-normal">
          Courses are ranked by student enrollment and recent publications. Select any title from the continued index to inspect its curriculum and outcomes.
        </p>
        <div className="p-4 rounded-xl bg-[#e8f3ec] border border-[#1b6b3a]/20 text-sm text-[#14532d] font-semibold">
          Showing top {featuredCourses.length} of {allSorted.length} published{' '}
          {allSorted.length === 1 ? 'course' : 'courses'}.
        </div>
      </div>
      <div className="relative z-10 pt-4 border-t border-[#e4d8b8] text-sm font-semibold text-[#14532d]">
        Tamil Nadu Volunteers
      </div>
    </div>
  );

  const renderContentsRightPage = (tocChunk: TocChunk, isContinued: boolean, pageNumberLabel: string) => (
    <div className="relative bg-[#fffaf0] text-slate-900 p-5 sm:p-7 flex flex-col justify-between min-h-[460px] md:min-h-[540px]">
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#e3d5b7]/55 to-transparent"
      />
      <div className="relative z-10 space-y-4">
        {renderPageHeader(isContinued ? t('book.contentsContinued') : t('book.contents'), 'INDEX')}

        <ol className="space-y-2.5">
          {tocChunk.items.map((rawCourse, localIdx) => {
            const course = localizeCourse(rawCourse, language);
            const globalIdx = tocChunk.startOffset + localIdx;
            const jumpTarget = getCourseJumpIndex(globalIdx);
            const jumpPageNum = getCourseDisplayPageNumber(globalIdx);

            return (
              <li key={course.id}>
                <button
                  type="button"
                  onClick={() => goToView(jumpTarget)}
                  className="w-full py-1.5 px-2 rounded-lg text-left flex items-baseline gap-2 min-w-0 hover:bg-[#e8f3ec]/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1b6b3a]"
                >
                  <span className="font-mono text-sm font-bold text-[#1b6b3a] shrink-0">
                    {String(globalIdx + 1).padStart(2, '0')}.
                  </span>
                  <span className="text-sm font-semibold text-slate-900 truncate min-w-0 tracking-normal">
                    {course.title}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex-1 min-w-[16px] border-b border-dotted border-[#8c7a56]"
                  />
                  <span className="font-mono text-sm font-bold text-[#14532d] shrink-0">
                    {jumpPageNum}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="relative z-10 pt-4 mt-4 border-t border-[#e4d8b8] flex items-center justify-between text-sm font-semibold text-[#14532d]">
        <button
          type="button"
          onClick={() => goToView(totalViews - 1)}
          className="text-[#1b6b3a] hover:underline font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1b6b3a] rounded"
        >
          {t('book.moreCourses')} &rarr;
        </button>
        <span className="font-mono">{pageNumberLabel}</span>
      </div>
    </div>
  );

  const renderCourseLeftPage = (rawCourse: Course, pageLabel: string) => {
    const course = localizeCourse(rawCourse, language);
    const courseModules = (modulesByCourse[course.id] || []).map((m) => localizeModule(m, language));
    const outcomes = deriveCourseOutcomes(course, courseModules).slice(0, 4);
    const shortDesc = truncateWords(course.description, 52);
    const durationText = formatCourseDurationDisplay(course, 'Self-paced');
    const levelText = formatCourseBookLevel(course.level);
    const instructorText = (course.instructor_name || '').trim() || 'TNV Faculty';
    const enrolledCount = Number(course.enrolled_count ?? 0) || 0;

    return (
      <div className="relative bg-[#fffaf0] text-slate-900 p-5 sm:p-7 flex flex-col justify-between min-h-[460px] md:min-h-[540px] rounded-xl md:rounded-l-xl md:rounded-r-none">
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#e3d5b7]/55 to-transparent"
        />

        <div className="relative z-10 space-y-4">
          {renderPageHeader(course.title, t('book.courseTag'))}

          {/* Chips: category, level, duration (NO price / Paid / Free badges) */}
          <div className="flex flex-wrap items-center gap-2">
            {course.category && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#e8f3ec] text-[#14532d] border border-[#1b6b3a]/25 text-sm font-semibold">
                {course.category}
              </span>
            )}
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#f5ecd4] text-[#1e1306] border border-[#d9cbb0] text-sm font-semibold">
              {levelText}
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white text-[#14532d] border border-[#1b6b3a]/25 text-sm font-semibold">
              {durationText}
            </span>
          </div>

          {enrolledCount >= 10 && (
            <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532d]">
              <Users className="w-4 h-4 text-[#1b6b3a] shrink-0" />
              <span>{enrolledCount} {t('book.studentsEnrolled')}</span>
            </div>
          )}

          {shortDesc && (
            <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed tracking-normal">
              {shortDesc}
            </p>
          )}

          {outcomes.length > 0 && (
            <div className="space-y-2 pt-1">
              <h4 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#14532d]">
                {t('book.whatYouGain')}
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-800 tracking-normal">
                {outcomes.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-2 w-2 h-2 rounded-full bg-[#1b6b3a] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Bottom Instructor Block + Page Number */}
        <div className="relative z-10 pt-5 mt-4 border-t border-[#e4d8b8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#1b6b3a] text-white font-bold text-sm flex items-center justify-center shrink-0">
              {getInitials(instructorText)}
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#1b6b3a]">
                {t('book.instructor')}
              </span>
              <span className="block text-sm font-bold text-slate-900 truncate">
                {instructorText}
              </span>
            </div>
          </div>

          <span className="font-mono text-sm font-bold text-[#14532d] shrink-0">
            {pageLabel}
          </span>
        </div>
      </div>
    );
  };

  const renderCourseRightPage = (rawCourse: Course, pageLabel: string) => {
    const course = localizeCourse(rawCourse, language);
    const orderedModules = [...(modulesByCourse[course.id] || [])]
      .sort((a, b) => a.order_index - b.order_index)
      .map((m) => localizeModule(m, language));
    const visibleModules = orderedModules.slice(0, 6);
    const hiddenModulesCount = Math.max(0, orderedModules.length - visibleModules.length);

    const enrollAction = getCourseBookEnrollAction(course.id, {
      isAuthenticated,
      role: role || user?.role,
      email: user?.email,
    });
    const translatedEnrollLabel =
      enrollAction.label === 'Open dashboard'
        ? t('book.openDashboard')
        : t('book.enroll');
    const levelLabel = formatCourseBookLevel(course.level).toLowerCase();
    const audienceLine =
      orderedModules.length <= 4 ? t('book.whoIsFor') : null;

    return (
      <div className="relative bg-[#fffaf0] text-slate-900 p-5 sm:p-7 flex flex-col justify-between min-h-[460px] md:min-h-[540px] rounded-xl md:rounded-r-xl md:rounded-l-none">
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#e3d5b7]/55 to-transparent"
        />

        <div className="relative z-10 space-y-4">
          {renderPageHeader(course.title, t('book.insideTag'))}

          {visibleModules.length === 0 ? (
            <p className="text-sm text-slate-800 leading-relaxed tracking-normal">
              {t('landing.catalogSubtitle')}
            </p>
          ) : (
            <div className="space-y-2">
              <ol className="divide-y divide-dashed divide-[#d8cab0] text-sm tracking-normal">
                {visibleModules.map((mod, mIdx) => (
                  <li
                    key={mod.id}
                    className="py-2 flex items-center justify-between gap-3 min-w-0"
                  >
                    <span className="font-semibold text-slate-900 truncate min-w-0">
                      <span className="font-mono text-[#1b6b3a] font-bold mr-2">
                        {String(mIdx + 1).padStart(2, '0')}
                      </span>
                      {mod.title}
                    </span>
                    <span className="text-sm font-semibold text-[#14532d] shrink-0">
                      {mod.session_count} {mod.session_count === 1 ? t('book.session') : t('book.sessions')}
                    </span>
                  </li>
                ))}
              </ol>
              {hiddenModulesCount > 0 && (
                <p className="text-sm font-semibold text-[#1b6b3a]">
                  + {hiddenModulesCount} {t('book.moreCourses')}
                </p>
              )}
            </div>
          )}

          {audienceLine && (
            <p className="text-sm text-slate-700 leading-relaxed tracking-normal pt-1" data-level={levelLabel}>
              {audienceLine}
            </p>
          )}
        </div>

        {/* Bottom Certificate Note + Enroll Button + Page Number */}
        <div className="relative z-10 pt-5 mt-4 border-t border-[#e4d8b8] space-y-4">
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#fff6d6] border border-[#f5c518]/75 text-sm font-semibold text-[#1e1306]">
            <Award className="w-4 h-4 text-[#b45309] shrink-0" />
            <span>{t('book.certificateOnCompletion')}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <Link to={enrollAction.to} className="flex-1">
              <Button
                variant="primary"
                size="md"
                className="w-full text-sm font-bold"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {translatedEnrollLabel}
              </Button>
            </Link>

            <span className="font-mono text-sm font-bold text-[#14532d] shrink-0 pl-2">
              {pageLabel}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderOpenHardcoverBook = (content: React.ReactNode) => (
    <div className="relative max-w-[1000px] mx-auto rounded-[20px] p-2.5 sm:p-3.5 bg-gradient-to-b from-[#1f7a43] to-[#0f3d22] border border-[#0f3d22] shadow-[0_24px_48px_-14px_rgba(15,61,34,0.42)]">
      {/* Center binding seam on desktop */}
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute inset-y-3.5 left-1/2 -translate-x-1/2 w-[3px] bg-[#cbb993] z-20 rounded-full"
      />
      <div className="relative rounded-xl overflow-hidden md:grid md:grid-cols-2 md:min-h-[540px] bg-[#fffaf0]">
        {content}
      </div>
    </div>
  );

  const currentUnit = units[activeIndex] || units[0];

  return (
    <div
      className="rounded-[24px] border border-[#e4d8b8] py-12 sm:py-14 px-4 sm:px-8 space-y-8 focus:outline-none"
      style={{
        background: 'radial-gradient(circle at center, #fbf6e6 0%, #efe5c8 100%)',
      }}
      role="region"
      aria-roledescription="course book"
      aria-label="TNV Workshop Course Book"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {isLoading ? (
        <div className="max-w-[1000px] h-[540px] mx-auto rounded-2xl bg-[#e4d8b8]/60 animate-pulse" />
      ) : (
        <div
          className={
            prefersReducedMotion
              ? 'w-full'
              : `w-full transition-opacity duration-200 ${isTurning ? 'opacity-85' : 'opacity-100'}`
          }
        >
          {/* Empty State */}
          {currentUnit.kind === 'empty' && (
            <div className="max-w-lg mx-auto rounded-2xl bg-[#fffaf0] border border-[#e4d8b8] p-10 text-center shadow-sm space-y-3">
              <BookOpen className="w-10 h-10 text-[#1b6b3a] mx-auto" />
              <h3 className="text-xl font-extrabold text-[#0f3d22] tracking-normal">
                {t('book.comingSoon')}
              </h3>
              <p className="text-sm text-slate-700 tracking-normal">
                {t('book.moreCoursesDesc')}
              </p>
            </div>
          )}

          {/* Mobile Single Opening Intro Page */}
          {currentUnit.kind === 'intro-only' && (
            <div className="max-w-lg mx-auto rounded-2xl p-2 bg-gradient-to-b from-[#1f7a43] to-[#0f3d22] shadow-lg overflow-hidden">
              <div className="rounded-xl overflow-hidden">{renderOpeningBrandLeftPage()}</div>
            </div>
          )}

          {/* Mobile Single Contents / Contents (continued) Page */}
          {currentUnit.kind === 'toc-single' && (
            <div className="max-w-lg mx-auto rounded-2xl p-2 bg-gradient-to-b from-[#1f7a43] to-[#0f3d22] shadow-lg overflow-hidden">
              <div className="rounded-xl overflow-hidden">
                {renderContentsRightPage(
                  currentUnit.tocChunk,
                  currentUnit.isContinued,
                  String(activeIndex + 1).padStart(2, '0')
                )}
              </div>
            </div>
          )}

          {/* Desktop Already-Open Intro / Contents Spread(s) */}
          {currentUnit.kind === 'toc-spread' &&
            renderOpenHardcoverBook(
              <>
                {currentUnit.isContinued
                  ? renderContinuedIndexLeftPage()
                  : renderOpeningBrandLeftPage()}
                {renderContentsRightPage(
                  currentUnit.tocChunk,
                  currentUnit.isContinued,
                  String(activeIndex + 1).padStart(2, '0')
                )}
              </>
            )}

          {/* Desktop Open Course Spread */}
          {currentUnit.kind === 'course-spread' &&
            renderOpenHardcoverBook(
              <>
                {renderCourseLeftPage(
                  currentUnit.course,
                  String(activeIndex + 1).padStart(2, '0')
                )}
                {renderCourseRightPage(
                  currentUnit.course,
                  String(activeIndex + 1).padStart(2, '0')
                )}
              </>
            )}

          {/* Mobile Single Left Page */}
          {currentUnit.kind === 'course-left' && (
            <div className="max-w-lg mx-auto rounded-2xl p-2 bg-gradient-to-b from-[#1f7a43] to-[#0f3d22] shadow-lg">
              {renderCourseLeftPage(
                currentUnit.course,
                String(activeIndex + 1).padStart(2, '0')
              )}
            </div>
          )}

          {/* Mobile Single Right Page */}
          {currentUnit.kind === 'course-right' && (
            <div className="max-w-lg mx-auto rounded-2xl p-2 bg-gradient-to-b from-[#1f7a43] to-[#0f3d22] shadow-lg">
              {renderCourseRightPage(
                currentUnit.course,
                String(activeIndex + 1).padStart(2, '0')
              )}
            </div>
          )}

          {/* Final Page: More courses */}
          {currentUnit.kind === 'more' &&
            renderOpenHardcoverBook(
              <>
                <div className="hidden md:flex relative bg-[#fffaf0] text-slate-900 p-7 flex-col justify-between min-h-[540px]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#e3d5b7]/55 to-transparent"
                  />
                  <div className="relative z-10 space-y-4">
                    {renderPageHeader('More courses', 'CATALOG')}
                    <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed tracking-normal">
                      Ready to see every track available this term? Open the full directory to browse detailed course syllabi and manage your enrollments.
                    </p>
                  </div>
                  <div className="relative z-10 pt-4 border-t border-[#e4d8b8] text-sm font-semibold text-[#14532d]">
                    Tamil Nadu Volunteers
                  </div>
                </div>

                <div className="relative bg-[#fffaf0] text-slate-900 p-6 sm:p-8 flex flex-col items-center justify-center text-center min-h-[420px] md:min-h-[540px] space-y-5">
                  <div
                    aria-hidden="true"
                    className="hidden md:block pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#e3d5b7]/55 to-transparent"
                  />
                  <div className="relative z-10 space-y-4 max-w-sm">
                    <div className="w-14 h-14 rounded-full bg-[#e8f3ec] border border-[#1b6b3a]/25 text-[#1b6b3a] flex items-center justify-center mx-auto">
                      <BookOpen className="w-7 h-7" />
                    </div>
                    <h3 className="text-[21px] font-extrabold text-[#0f3d22] tracking-normal">
                      {t('book.moreCourses')}
                    </h3>
                    <p className="text-sm text-slate-800 leading-relaxed tracking-normal">
                      {t('book.moreCoursesDesc')}
                    </p>
                    <Link to="/student/available-courses" className="inline-block pt-1">
                      <Button
                        variant="primary"
                        size="lg"
                        className="rounded-full"
                        rightIcon={<ArrowRight className="w-4 h-4" />}
                      >
                        {t('book.viewAllLink')}
                      </Button>
                    </Link>
                  </div>
                </div>
              </>
            )}
        </div>
      )}

      {/* Bottom Controls: Round Prev/Next + "3 / 12" Counter */}
      {totalViews > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={handlePrev}
            disabled={activeIndex === 0}
            aria-label={t('book.prevPage')}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white hover:bg-[#1b6b3a] text-[#14532d] hover:text-white border border-[#1b6b3a]/35 shadow-xs transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1b6b3a]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <p
            className="text-sm font-bold text-[#0f3d22] min-w-[4rem] text-center tracking-normal"
            aria-live="polite"
          >
            {activeIndex + 1} / {totalViews}
          </p>

          <button
            type="button"
            onClick={handleNext}
            disabled={activeIndex >= totalViews - 1}
            aria-label={t('book.nextPage')}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white hover:bg-[#1b6b3a] text-[#14532d] hover:text-white border border-[#1b6b3a]/35 shadow-xs transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1b6b3a]"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};
