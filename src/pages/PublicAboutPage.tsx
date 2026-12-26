import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PalmLeafBook, PalmLeafPage } from '../components/about/PalmLeafBook';

const ABOUT_BOOK_PAGES: PalmLeafPage[] = [
  {
    id: 'cover',
    isCover: true,
    logoSrc: '/tnv-logo.png',
    logoAlt: 'Tamil Nadu Volunteers (TNV) Logo',
    heading: 'Official Learning & Service Portal',
    highlight: 'TNV Workshop',
    description: 'Learn. Serve. Lead.',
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

export const PublicAboutPage: React.FC = () => {
  useEffect(() => {
    document.title = 'TNV Workshop | Tamil Nadu Volunteers';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', 'TNV Workshop | Tamil Nadu Volunteers');
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0D4825] text-white overflow-x-hidden">
      {/* Standalone White Sticky Header */}
      <header className="sticky top-0 z-40 w-full bg-white text-slate-900 border-b border-slate-200/90 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src="/tnv-logo.png"
              alt="Tamil Nadu Volunteers Logo"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-contain shrink-0 ring-1 ring-tnv-green/20 bg-white"
            />
            <div className="min-w-0 leading-tight">
              <span className="block sm:inline text-xs sm:text-sm md:text-base font-extrabold tracking-tight text-slate-900">
                Tamil Nadu Volunteers
              </span>
              <span className="hidden sm:inline text-slate-400 font-bold"> / </span>
              <span className="block sm:inline text-[11px] sm:text-sm md:text-base text-tnv-green font-tamil font-bold">
                தமிழ்நாடு தன்னார்வலர்கள்
              </span>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center justify-center px-5 py-2 rounded-full bg-tnv-green hover:bg-tnv-green-hover text-white text-xs sm:text-sm font-bold shadow-sm transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-tnv-green focus-visible:ring-offset-2"
          >
            Log in
          </Link>
        </div>
      </header>

      {/* Full-Width Dark-Green Hero Section (preserved in both light and dark themes) */}
      <main
        className="flex-1 flex flex-col justify-between relative"
        style={{
          background:
            'radial-gradient(circle at 80% 25%, rgba(27, 107, 58, 0.55) 0%, rgba(13, 72, 37, 0.98) 48%, #062111 100%)',
        }}
      >
        {/* Subtle decorative background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-brand-yellow/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-80 h-80 rounded-full bg-brand-400/10 blur-3xl"
        />

        <section className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20 my-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            {/* Left Column: Hero Copy */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6 text-left">
              <div className="space-y-1">
                <p className="font-tamil text-base sm:text-xl font-semibold text-tnv-yellow tracking-normal">
                  இயன்றதை இணைந்து செய்வோம்!
                </p>
                <p className="text-sm font-semibold text-white/95 tracking-normal">
                  Let&apos;s learn together, serve together
                </p>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-black text-white leading-[1.1] tracking-[-0.02em]">
                Learn with purpose. Serve with pride.
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-emerald-50/90 leading-relaxed tracking-normal max-w-xl">
                Join the TNV Workshop to learn practical skills from expert instructors, earn
                certificates, and grow into a leader your community can count on. Every course you
                complete prepares you to serve better, in your district, your campus, and beyond.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 rounded-full bg-tnv-yellow hover:bg-tnv-yellow-hover text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-black/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Start Learning</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/#courses"
                  className="inline-flex items-center justify-center px-6 sm:px-7 py-3.5 rounded-full bg-transparent border-2 border-white/80 text-white hover:bg-white/10 font-bold text-sm sm:text-base transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-tnv-yellow"
                >
                  Explore Courses
                </Link>
              </div>

              {/* Thirukkural Quote */}
              <blockquote className="pt-2 border-l-2 border-tnv-yellow/60 pl-4 max-w-xl">
                <p className="text-xs sm:text-sm text-[#FDE68A] font-tamil leading-relaxed space-y-0.5">
                  <span className="block">கற்க கசடறக் கற்பவை கற்றபின்</span>
                  <span className="block">நிற்க அதற்குத் தக.</span>
                </p>
                <footer className="mt-1 text-[11px] font-medium text-emerald-100/80">
                  &mdash; திருக்குறள் 391 (Thirukkural 391)
                </footer>
              </blockquote>
            </div>

            {/* Right Column: Interactive Palm-Leaf Manuscript */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <PalmLeafBook pages={ABOUT_BOOK_PAGES} />
            </div>
          </div>
        </section>

        {/* Bottom Footnote */}
        <footer className="relative z-10 w-full border-t border-white/10 py-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto text-center sm:text-left">
            <p className="text-xs text-emerald-100/75">
              Figures sourced from tamilnaduvolunteers.org.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
};
