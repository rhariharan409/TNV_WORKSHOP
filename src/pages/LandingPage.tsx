import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { dataProvider } from '../lib/dataProvider';
import { useLanguage } from '../context/LanguageContext';
import {
  formatLocalizedCourseDuration,
  getLocalizedCategoryLabel,
  localizeCourse,
  localizeModule,
} from '../lib/localization';
import { Course, CourseBookModuleSummary } from '../types/database';
import { getCardAccent, cn } from '../lib/utils';
import { HELPLINE, SUPPORT_EMAIL } from '../config/contact';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent } from '../components/ui/Card';
import { PalmLeafBook, PalmLeafPage } from '../components/about/PalmLeafBook';
import { CourseBook } from '../components/about/CourseBook';
import { Logo } from '../components/common/Logo';
import { LOGO_MARK, SITE_NAME } from '../config/brand';
import { usePageTitle } from '../hooks/usePageTitle';

export const SHOW_COURSE_BOOK = true;
export const SHOW_LEGACY_ABOUT = false;
export const SHOW_LEGACY_LOWER = false;
import {
  ArrowDown,
  ArrowRight,
  Award,
  Users,
  FileCode2,
  HelpCircle,
  ChevronRight,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';

const HERO_BOOK_PAGES: PalmLeafPage[] = [
  {
    id: 'cover',
    isCover: true,
    logoSrc: LOGO_MARK,
    logoAlt: 'Tamil Nadu Volunteers (TNV) Logo',
    heading: 'Official Learning & Service Portal',
    highlight: 'Learn. Serve. Lead.',
    description: 'Practical training, verified certificates, and civic leadership across Tamil Nadu.',
  },
  {
    id: 'who-we-are',
    heading: 'Who we are',
    highlight: '10,000+',
    description:
      'A registered volunteer body with 80G and CSR approval, growing a network of volunteers and NGOs. Goal: 10 volunteers in every panchayat.',
  },
  {
    id: 'youth-leadership',
    heading: 'Youth & Leadership',
    highlight: '1 lakh+',
    description:
      'Young people engaged in leadership workshops and civic programmes.',
  },
  {
    id: 'education',
    heading: 'Education',
    highlight: '100',
    description:
      'Free tuition centres, with IIT Madras and TAHDCO collaboration and 100+ student authors published.',
  },
  {
    id: 'awareness',
    heading: 'Awareness',
    highlight: '89,000',
    description:
      'Students trained in 250+ awareness sessions across 38 districts.',
  },
  {
    id: 'recognition',
    heading: 'Recognition',
    highlight: 'Sevai Semmal Awards',
    description:
      'Honouring one grassroots volunteer per district, held at IIT Madras in December 2025.',
  },
  {
    id: 'tnv-club',
    heading: 'TNV Club',
    highlight: 'Since May 2026',
    description:
      'A youth programme for school and college students: leadership, internships, skills.',
  },
  {
    id: 'your-turn',
    heading: 'Your turn',
    highlight: 'Begin your journey',
    ctaLabel: 'Log in',
    ctaTo: '/login',
  },
];

const HERO_STATS = [
  { value: '10,000+', label: 'Volunteers & NGO network' },
  { value: '1 lakh+', label: 'Youth in leadership workshops' },
  { value: '100', label: 'Free tuition centres' },
  { value: '89,000', label: 'Students trained across 38 districts' },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const [courses, setCourses] = useState<Course[]>([]);
  const [modulesByCourse, setModulesByCourse] = useState<Record<string, CourseBookModuleSummary[]>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [verifyCertId, setVerifyCertId] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [hasScrolled, setHasScrolled] = useState(false);
  const location = useLocation();

  const heroStats = [
    { value: '10,000+', label: t('landing.statVolunteers') },
    { value: '1 lakh+', label: t('landing.statYouth') },
    { value: '100', label: t('landing.statTuition') },
    { value: '89,000', label: t('landing.statTrained') },
  ];

  const localizedCourses = React.useMemo(
    () => courses.map((course) => localizeCourse(course, language)),
    [courses, language]
  );

  const localizedModulesByCourse = React.useMemo(() => {
    const out: Record<string, CourseBookModuleSummary[]> = {};
    Object.entries(modulesByCourse).forEach(([cid, list]) => {
      out[cid] = (list || []).map((mod) => localizeModule(mod, language));
    });
    return out;
  }, [modulesByCourse, language]);

  usePageTitle(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      dataProvider.getCourses({ publishedOnly: true }),
      dataProvider.getPublicCourseEnrollmentCounts(),
    ]).then(async ([data, publicCounts]) => {
      if (!active) return;
      const mergedCourses = (data || []).map((course) => {
        const publicCount = publicCounts[course.id];
        if (typeof publicCount === 'number') {
          return {
            ...course,
            enrolled_count: Math.max(Number(course.enrolled_count ?? 0) || 0, publicCount),
          };
        }
        return course;
      });
      setCourses(mergedCourses);
      try {
        const mods = await dataProvider.getPublishedCourseBookModules(
          mergedCourses.map((c) => c.id)
        );
        if (active) setModulesByCourse(mods);
      } catch {
        // Keep empty module map if module lookup fails
      } finally {
        if (active) setIsLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      const target = document.getElementById(targetId);
      if (target) {
        window.requestAnimationFrame(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }
  }, [location.hash]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const getScrollTop = () =>
      window.scrollY ||
      window.pageYOffset ||
      document.documentElement?.scrollTop ||
      document.body?.scrollTop ||
      0;

    const onScroll = () => {
      setHasScrolled(getScrollTop() > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, []);

  const scrollToCourses = (e?: React.MouseEvent<HTMLElement>) => {
    e?.preventDefault();
    const el = document.getElementById('courses');
    if (el) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      window.history.replaceState(null, '', '/#courses');
    }
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = verifyCertId.trim();
    if (cleanId) {
      navigate(`/verify-certificate/${encodeURIComponent(cleanId)}`);
    } else {
      navigate('/verify-certificate');
    }
  };

  const howItWorksSteps = [
    {
      num: 1,
      title: t('how.step1Title'),
      desc: t('how.step1Desc'),
    },
    {
      num: 2,
      title: t('how.step2Title'),
      desc: t('how.step2Desc'),
    },
    {
      num: 3,
      title: t('how.step3Title'),
      desc: t('how.step3Desc'),
    },
    {
      num: 4,
      title: t('how.step4Title'),
      desc: t('how.step4Desc'),
    },
  ];

  const steps = [
    { title: '1. Registration', desc: 'Sign up with your college details and enroll in a course.' },
    { title: '2. Learning Modules', desc: 'Follow structured modules at your own pace.' },
    { title: '3. Video Lectures', desc: 'Watch recorded sessions and review course materials.' },
    { title: '4. Practical Assignments', desc: 'Complete practical tasks and submit your work for review.' },
    { title: '5. Final Assessment', desc: 'Take the course exam if your track includes one.' },
    { title: '6. Course Certificate', desc: 'Receive a verified certificate with a unique verification ID.' },
  ];

  const faqs = [
    { q: t('faq.q1'), a: t('faq.a1') },
    { q: t('faq.q2'), a: t('faq.a2') },
    { q: t('faq.q3'), a: t('faq.a3') },
    { q: t('faq.q4'), a: t('faq.a4') },
  ];

  return (
    <div className="bg-white dark:bg-slate-950">
      {/* 1. BRAND-GREEN HERO + STATS STAGE */}
      <section className="landing-hero-stage relative flex flex-col overflow-x-clip bg-gradient-to-br from-brand-green-sidebar via-brand-green-dark to-brand-950 text-white">
        <div className="flex-1 flex items-center w-full">
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-center">
            {/* Left Column: Hero Copy */}
            <div className="lg:col-span-6 space-y-4 sm:space-y-5 text-left">
              <div className="space-y-1.5">
                <p
                  lang="ta"
                  className="font-tamil text-sm sm:text-base font-semibold text-brand-yellow leading-[1.65] tracking-normal [text-wrap:balance]"
                >
                  இயன்றதை இணைந்து செய்வோம்!
                </p>
                <p className="text-sm sm:text-base font-semibold text-emerald-50 leading-[1.65] tracking-normal [text-wrap:balance]">
                  {t('landing.heroSub')}
                </p>
              </div>

              <h1 className="font-sans text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-[1.12] tracking-[-0.02em]">
                {t('landing.heroTitle')}
              </h1>

              <p className="text-sm sm:text-base text-emerald-50 font-normal leading-relaxed tracking-normal max-w-xl">
                {t('landing.heroDesc')}
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-1">
                <Link to="/register" className="w-full sm:w-auto">
                  <Button
                    variant="yellow"
                    size="lg"
                    className="w-full sm:w-auto rounded-full"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    {t('landing.startLearning')}
                  </Button>
                </Link>

                <a href="/#courses" onClick={scrollToCourses} className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto rounded-full bg-transparent dark:bg-transparent border-2 border-white/80 dark:border-white/80 text-white dark:text-white font-bold hover:bg-white/10 dark:hover:bg-white/10 hover:text-white focus:ring-white focus:ring-offset-0"
                  >
                    {t('landing.exploreCourses')}
                  </Button>
                </a>
              </div>
            </div>

            {/* Right Column: Interactive Palm-Leaf Manuscript (stacks underneath on mobile) */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end min-w-0">
              <PalmLeafBook pages={HERO_BOOK_PAGES} />
            </div>
          </div>
          </div>
        </div>

        {/* Slim Stats Strip + Scroll Cue above next section's rounded white strip */}
        <div className="bg-tnv-green-dark/90 border-t border-white/20 pb-8 sm:pb-9">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 sm:pt-4 pb-2 space-y-2">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {heroStats.map((stat) => (
                <div key={stat.value} className="space-y-0.5">
                  <p className="font-sans text-base sm:text-xl font-extrabold text-brand-yellow tracking-normal">
                    {stat.value}
                  </p>
                  <p className="text-xs sm:text-sm text-white font-normal tracking-normal leading-snug">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
            <div className="pt-1.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <p className="text-xs sm:text-sm text-emerald-50 font-normal tracking-normal">
                {t('landing.statSource')}
              </p>

              <button
                type="button"
                onClick={() => scrollToCourses()}
                aria-hidden={hasScrolled}
                tabIndex={hasScrolled ? -1 : 0}
                className={cn(
                  'inline-flex items-center justify-center sm:justify-end gap-2 min-h-[44px] px-2 py-1 text-xs sm:text-sm font-semibold text-emerald-50 hover:text-brand-yellow transition-opacity duration-300 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow rounded-full self-center sm:self-auto',
                  hasScrolled ? 'opacity-0 pointer-events-none' : 'opacity-100'
                )}
              >
                <span>{t('landing.scrollExplore')}</span>
                <ArrowDown className="w-4 h-4 animate-bounce-gentle motion-reduce:animate-none shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. AVAILABLE COURSES (White rounded top strip peeking ~40px on first screen) */}
      <section
        id="courses"
        className="relative z-10 -mt-7 scroll-mt-24 rounded-t-[28px] sm:rounded-t-[36px] bg-white dark:bg-slate-950 pt-10 sm:pt-14 pb-14 lg:pb-16 border-b border-slate-200 dark:border-slate-800 shadow-[0_-6px_24px_-10px_rgba(0,0,0,0.22)]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <Badge variant="brand">{t('landing.catalogBadge')}</Badge>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-normal">
                {t('landing.availableCourses')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 tracking-normal">
                {t('landing.catalogSubtitle')}
              </p>
            </div>
            <Link to="/student/available-courses">
              <Button variant="outline" size="sm" rightIcon={<ChevronRight className="w-4 h-4" />}>
                {t('landing.viewAllCourses')}
              </Button>
            </Link>
          </div>

          {SHOW_COURSE_BOOK ? (
            <CourseBook
              courses={localizedCourses}
              modulesByCourse={localizedModulesByCourse}
              isLoading={isLoading}
            />
          ) : isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-96 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"></div>
              ))}
            </div>
          ) : courses.length === 0 ? (
            <Card className="p-12 text-center text-slate-600 dark:text-slate-300">
              <BookOpen className="w-12 h-12 mx-auto text-slate-400 mb-3" />
              <h4 className="font-bold text-base text-slate-900 dark:text-white">{t('book.comingSoon')}</h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto mt-1 tracking-normal">
                {t('book.comingSoonDesc')}
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((c, idx) => {
                const accent = getCardAccent(c.category || idx);
                return (
                  <Card
                    key={c.id}
                    className={cn(
                      'hover-card overflow-hidden flex flex-col justify-between shadow-sm',
                      accent.topBorder
                    )}
                  >
                    <div>
                      <div className="relative h-48 w-full bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center p-3 border-b border-slate-100 dark:border-slate-800">
                        <img
                          src={c.thumbnail_url || LOGO_MARK}
                          alt={c.title}
                          className="w-full h-full object-contain max-h-40"
                        />
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                          <Badge variant={c.is_paid ? 'warning' : 'outline'}>
                            {c.is_paid ? `${t('common.paid').toUpperCase()} • ₹${c.price || 0}` : t('common.free').toUpperCase()}
                          </Badge>
                          <Badge variant="brand">{getLocalizedCategoryLabel(c.category || 'Technical Track', t)}</Badge>
                        </div>
                      </div>

                      <div className="p-5 space-y-2">
                        <h3 className="font-bold text-base text-slate-900 dark:text-white tracking-normal line-clamp-1">
                          {c.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 tracking-normal line-clamp-2">
                          {c.description || 'Structured modules, recorded sessions, and graded assessments.'}
                        </p>
                      </div>
                    </div>

                    <CardContent className="p-5 pt-0 space-y-3">
                      <div className="space-y-1.5 pt-3 border-t border-emerald-200/60 dark:border-emerald-800/40 text-xs">
                        <div className="flex justify-between text-slate-600 dark:text-slate-300 tracking-normal">
                          <span>{t('student.courses.durationLabel')}</span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {formatLocalizedCourseDuration(c, t('duration.selfPaced'), t)}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600 dark:text-slate-300 tracking-normal">
                          <span>{t('role.instructor')}:</span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {c.instructor_name || t('book.facultyFallback')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40">
                        <Link to="/student/available-courses" className="flex-1">
                          <Button variant="outline" size="sm" className="w-full">
                            Preview
                          </Button>
                        </Link>
                        <Link to={`/register?course=${c.id}`} className="flex-1">
                          <Button variant="primary" size="sm" className="w-full">
                            Enroll
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. ABOUT TNV WORKSHOP */}
      {SHOW_LEGACY_ABOUT ? (
        <section
          id="about"
          className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16"
        >
          <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-10 shadow-sm dark:bg-slate-900 dark:border-slate-800 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-4">
                <Badge variant="brand">About TNV Workshop</Badge>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-normal">
                  Practical Technical Training for Students Across Tamil Nadu
                </h2>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base tracking-normal">
                  Run by <span className="font-semibold text-brand-green dark:text-emerald-400">Tamilnadu Volunteers Trust</span>, TNV Workshop helps college students bridge textbook theory and real-world software work through structured modules, reviewed assignments, and verified certificates.
                </p>
              </div>

              {/* Thirukkural Quote moved from Hero to About */}
              <blockquote className="lg:col-span-5 p-5 rounded-2xl bg-brand-green-tint/70 dark:bg-emerald-950/35 border-l-4 border-brand-green dark:border-emerald-500 space-y-2">
                <p
                  lang="ta"
                  className="font-tamil text-sm sm:text-base font-semibold text-slate-900 dark:text-emerald-100 leading-relaxed tracking-normal"
                >
                  <span className="block">கற்க கசடறக் கற்பவை கற்றபின்</span>
                  <span className="block">நிற்க அதற்குத் தக.</span>
                </p>
                <footer className="text-xs sm:text-sm font-medium text-brand-green-dark dark:text-emerald-300 tracking-normal">
                  &mdash; திருக்குறள் 391 (Thirukkural 391)
                </footer>
              </blockquote>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-brand-50/60 dark:bg-brand-950/40 border border-brand-100 dark:border-brand-900/50 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-brand-green text-white flex items-center justify-center font-bold shadow-xs">
                  <FileCode2 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base tracking-normal">Practical Projects</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed tracking-normal">
                  Build working web and software projects step by step instead of only reading slides.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-brand-yellow-tint/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-brand-yellow text-slate-900 flex items-center justify-center font-bold shadow-xs">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base tracking-normal">Verified Certificates</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed tracking-normal">
                  Certificates are issued after completing required modules and passing course assessments, each with a public verification link.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center font-bold shadow-xs">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base tracking-normal">Live Mentor Support</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed tracking-normal">
                  Ask questions in live sessions and learn alongside students from colleges across the state.
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section
          id="about"
          className="scroll-mt-24 pt-[76px] pb-[72px] px-4 sm:px-6 lg:px-8 border-b border-[#e4d8b8]"
          style={{ background: 'linear-gradient(180deg, #fbf6e6 0%, #f3ead0 100%)' }}
        >
          <div className="max-w-[1000px] mx-auto">
            <div className="flex flex-col items-center text-center">
              <p className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.18em] text-[#14532d]">
                {t('about.kicker')}
              </p>

              {/* Gold ornament line with center diamond */}
              <div
                className="mt-3 mb-7 flex items-center justify-center gap-3 w-36"
                aria-hidden="true"
              >
                <span className="h-[1.5px] flex-1 bg-[#c99b10]" />
                <span className="w-2.5 h-2.5 rotate-45 bg-[#f5c518] border border-[#b4860b]" />
                <span className="h-[1.5px] flex-1 bg-[#c99b10]" />
              </div>
            </div>

            <blockquote className="text-center">
              <p
                lang="ta"
                className="font-tamil text-[26px] md:text-[38px] font-bold text-[#0f3d22] leading-[1.35] tracking-normal"
              >
                <span className="block">கற்க கசடறக் கற்பவை கற்றபின்</span>
                <span className="block">நிற்க அதற்குத் தக.</span>
              </p>
              <p className="mt-4 text-[15px] md:text-[16px] italic text-slate-800 leading-relaxed tracking-normal">
                {t('about.translation')}
              </p>
              <footer className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-[#14532d]">
                {t('about.kuralCitation')}
              </footer>
            </blockquote>

            <p className="mt-8 mx-auto max-w-[640px] text-center text-[16px] md:text-[18px] text-slate-800 leading-relaxed tracking-normal">
              {t('about.bodyPrefix')}
              <strong className="font-bold text-[#1b6b3a]">
                {t('about.trustName')}
              </strong>
              {t('about.bodySuffix')}
            </p>

            <div className="mt-10 border-t-[3px] border-[#f5c518] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#d8cca8]">
              {[
                {
                  title: t('about.pillar1Title'),
                  desc: t('about.pillar1Desc'),
                },
                {
                  title: t('about.pillar2Title'),
                  desc: t('about.pillar2Desc'),
                },
                {
                  title: t('about.pillar3Title'),
                  desc: t('about.pillar3Desc'),
                },
              ].map((col) => (
                <div
                  key={col.title}
                  className="py-6 md:py-7 md:px-7 first:md:pl-2 last:md:pr-2 text-left"
                >
                  <h3 className="text-[17px] md:text-[18px] font-bold text-[#0f3d22] tracking-normal">
                    {col.title}
                  </h3>
                  <p className="mt-2 text-[15px] text-slate-800 leading-relaxed tracking-normal">
                    {col.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {SHOW_LEGACY_LOWER ? (
        <>
          {/* 4. HOW TNV WORKSHOP WORKS */}
          <section
            id="how-it-works"
            className="scroll-mt-24 bg-navy-800 text-white py-14 lg:py-20 border-y border-brand-900/60"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="text-center max-w-3xl mx-auto space-y-3">
                <span className="text-sm font-bold tracking-wider text-brand-yellow uppercase">
                  Learning Path
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-normal">
                  How TNV Workshop Works
                </h2>
                <p className="text-slate-200 text-sm sm:text-base leading-relaxed tracking-normal">
                  A clear, step-by-step path from registration to earning your course certificate.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {steps.map((st, idx) => (
                  <div
                    key={st.title}
                    className="p-6 rounded-2xl bg-navy-900/90 border border-brand-900/50 hover:border-brand-yellow/60 transition-all space-y-2 relative group shadow-sm"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-green group-hover:bg-brand-yellow group-hover:text-slate-900 text-white font-bold text-xs mb-3 transition-colors">
                      0{idx + 1}
                    </div>
                    <h4 className="font-bold text-base text-white tracking-normal">{st.title}</h4>
                    <p className="text-sm text-slate-200 leading-relaxed tracking-normal">{st.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 5. FREQUENTLY ASKED QUESTIONS */}
          <section
            id="faq"
            className="scroll-mt-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 space-y-8"
          >
            <div className="text-center space-y-2">
              <Badge variant="brand">Got Questions?</Badge>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-normal">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {faqs.map((faq) => (
                <div
                  key={faq.q}
                  className="p-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 space-y-2 shadow-sm"
                >
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 tracking-normal">
                    <HelpCircle className="w-4 h-4 text-brand-green shrink-0" />
                    <span>{faq.q}</span>
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-6 tracking-normal">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 6. CALL TO ACTION BANNER */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
            <div className="rounded-3xl bg-gradient-to-r from-brand-green-dark via-brand-green to-emerald-900 p-8 sm:p-12 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-8 border border-brand-green/30">
              <div className="space-y-3 max-w-xl text-center md:text-left">
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-normal">
                  Ready to Upgrade Your Engineering Career?
                </h3>
                <p className="text-emerald-50 text-sm sm:text-base leading-relaxed tracking-normal">
                  Join engineering students across Tamil Nadu already learning in TNV Workshop cohorts. Register today to lock in your seat and build real systems.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <Link to="/register">
                  <Button variant="yellow" size="lg" className="rounded-full font-bold">
                    Register &amp; Start Learning
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button
                    variant="outline"
                    size="lg"
                    className="rounded-full bg-transparent dark:bg-transparent border-2 border-white/80 dark:border-white/80 text-white dark:text-white font-bold hover:bg-white/10 dark:hover:bg-white/10 hover:text-white focus:ring-white focus:ring-offset-0"
                  >
                    Contact Helpline
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          {/* 4. HOW IT WORKS (Cream Gradient) */}
          <section
            id="how-it-works"
            className="scroll-mt-24 py-14 lg:py-20 border-y border-[#e4d8b8]"
            style={{
              background: 'linear-gradient(180deg, #fbf6e6 0%, #f3ead0 100%)',
            }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="max-w-2xl space-y-2">
                <span className="inline-block text-xs sm:text-sm font-extrabold uppercase tracking-[0.16em] text-[#1b6b3a]">
                  {t('how.kicker')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f3d22] tracking-normal">
                  {t('how.title')}
                </h2>
                <p className="text-[15px] sm:text-base text-slate-800 leading-relaxed tracking-normal">
                  {t('how.subtitle')}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
                {/* Left: 4 Vertical Steps with Dotted Gold Connector & Numbered Green Circles */}
                <div className="md:col-span-6 relative">
                  <ol className="relative space-y-7">
                    {howItWorksSteps.map((step, idx) => (
                      <li key={step.num} className="relative pl-14">
                        {idx < howItWorksSteps.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="absolute left-[18px] top-10 bottom-[-28px] w-0 border-l-2 border-dotted border-[#f5c518]"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-0.5 w-9 h-9 rounded-full bg-[#1b6b3a] text-white font-bold text-[15px] flex items-center justify-center shadow-xs"
                        >
                          {step.num}
                        </span>
                        <div className="space-y-1">
                          <h3 className="text-base sm:text-lg font-extrabold text-[#0f3d22] tracking-normal">
                            {step.title}
                          </h3>
                          <p className="text-[15px] sm:text-base text-slate-800 leading-relaxed tracking-normal">
                            {step.desc}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Right: Static Sample Certificate Card + Verify Certificate Box */}
                <div className="md:col-span-6 space-y-5">
                  <div className="rounded-2xl bg-white border-2 border-[#f5c518] p-6 sm:p-7 shadow-sm space-y-5">
                    <div className="flex items-center justify-between gap-3 border-b border-[#e4d8b8] pb-3.5">
                      <div className="flex items-center gap-2.5">
                        <Logo
                          variant="mark"
                          size="sm"
                        />
                        <span className="text-[15px] font-bold text-[#0f3d22] tracking-normal">
                          {SITE_NAME}
                        </span>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#fff6d6] border border-[#f5c518] text-xs font-extrabold uppercase tracking-[0.14em] text-[#14532d]">
                        {t('how.sampleBadge')}
                      </span>
                    </div>

                    <div className="space-y-2 py-2">
                      <p className="text-[15px] text-slate-700 tracking-normal">
                        {t('how.sampleTitle')}
                      </p>
                      <p className="text-2xl font-extrabold text-[#0f3d22] tracking-normal">
                        {t('how.sampleStudent')}
                      </p>
                      <p className="text-[15px] text-slate-700 tracking-normal">
                        {t('book.certificateOnCompletion')}
                      </p>
                      <p className="text-lg font-bold text-[#1b6b3a] tracking-normal">
                        {t('how.sampleCourse')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-[#e4d8b8] text-[15px]">
                      <div className="flex items-center gap-2 font-mono font-bold text-slate-900">
                        <Award className="w-4 h-4 text-[#1b6b3a] shrink-0" />
                        <span>TNV-XXXX-0000</span>
                      </div>
                      <span className="text-[15px] font-semibold text-[#14532d]">
                        {t('how.onlineVerified')}
                      </span>
                    </div>
                  </div>

                  {/* Verify a Certificate Box */}
                  <form
                    onSubmit={handleVerifySubmit}
                    className="rounded-2xl bg-white border border-[#e4d8b8] p-5 sm:p-6 shadow-xs space-y-3"
                  >
                    <label
                      htmlFor="landing-verify-cert-id"
                      className="block text-base font-extrabold text-[#0f3d22] tracking-normal"
                    >
                      {t('how.verifyBoxTitle')}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="landing-verify-cert-id"
                          type="text"
                          value={verifyCertId}
                          onChange={(e) => setVerifyCertId(e.target.value)}
                          placeholder={t('how.verifyPlaceholder')}
                          className="w-full min-h-[44px] h-11 pl-10 pr-4 rounded-xl border border-slate-300 bg-white text-base lg:text-[15px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-[#1b6b3a] focus:ring-2 focus:ring-[#1b6b3a]/25"
                        />
                      </div>
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        className="h-11 px-6 text-[15px] w-full sm:w-auto"
                      >
                        {t('how.verifyButton')}
                      </Button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </section>

          {/* 5. FAQ (Single-column Accordion with Divider Lines) */}
          <section
            id="faq"
            className="scroll-mt-24 max-w-[820px] mx-auto px-4 sm:px-6 py-14 lg:py-16 space-y-8"
          >
            <div className="space-y-2">
              <span className="inline-block text-xs sm:text-sm font-extrabold uppercase tracking-[0.16em] text-[#1b6b3a]">
                {t('faq.kicker')}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-normal">
                {t('faq.title')}
              </h2>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                const panelId = `landing-faq-panel-${idx}`;
                return (
                    <div key={faq.q} className="py-1 sm:py-1.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="hover-row w-full flex items-center justify-between gap-4 text-left px-3 py-3 sm:py-3.5 rounded-lg"
                    >
                      <span className="hover-row-title text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-normal">
                        {faq.q}
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 text-[#1b6b3a] dark:text-emerald-400 flex items-center justify-center shrink-0"
                      >
                        {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div
                        id={panelId}
                        className="pt-3 pr-10 text-base text-slate-700 dark:text-slate-300 leading-relaxed tracking-normal"
                      >
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 6. CLOSING STRIP */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-4">
            <div className="rounded-3xl bg-gradient-to-r from-[#14532d] via-[#1b6b3a] to-[#0f3d22] p-8 sm:p-12 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#14532d]">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-normal text-white">
                  {t('closing.title')}
                </h2>
                <p className="text-[15px] sm:text-base text-emerald-50 leading-relaxed tracking-normal">
                  {t('closing.subtitle')}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
                <Link to="/register" className="w-full sm:w-auto">
                  <Button
                    variant="yellow"
                    size="lg"
                    className="w-full sm:w-auto rounded-full text-[15px]"
                  >
                    {t('nav.register')}
                  </Button>
                </Link>
                <Link to="/login" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto rounded-full bg-transparent dark:bg-transparent border-2 border-white/80 dark:border-white/80 text-white dark:text-white font-bold hover:bg-white/10 dark:hover:bg-white/10 hover:text-white focus:ring-white focus:ring-offset-0 text-[15px]"
                  >
                    {t('nav.login')}
                  </Button>
                </Link>
              </div>
            </div>

            <p className="text-center text-[15px] text-slate-700 dark:text-slate-300 tracking-normal">
              {t('closing.helpPrefix')}{' '}
              <a
                href={`tel:${HELPLINE.replace(/\s+/g, '')}`}
                className="font-semibold text-[#1b6b3a] dark:text-emerald-400 hover:underline"
              >
                {HELPLINE}
              </a>{' '}
              {t('closing.helpOr')}{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-semibold text-[#1b6b3a] dark:text-emerald-400 hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
          </section>
        </>
      )}
    </div>
  );
};
