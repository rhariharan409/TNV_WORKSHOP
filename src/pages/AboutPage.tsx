import React from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Code2, Users2, Target } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Intro */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="brand">About TNV Workshop</Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Practical Technical Training for Students
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          TNV Workshop helps students build practical skills alongside their college coursework through structured lessons, guided assignments, and real project feedback.
        </p>
      </div>

      {/* Core Principles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="p-6 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400 flex items-center justify-center font-bold">
            <Code2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Hands-on Implementation</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Focus on building working applications, clean data models, and practical skills rather than only reading slides.
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center font-bold">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Verified Completion</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Certificates are earned only after completing all required course modules and passing course assessments.
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center font-bold">
            <Users2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Instructor Guidance</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Learn directly with experienced mentors and instructors who review submissions and answer doubts in live sessions.
          </p>
        </Card>
      </div>

      {/* Organization Overview */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-4 flex flex-col items-center text-center space-y-3">
          <div className="h-28 w-28 rounded-full overflow-hidden shadow-md border-2 border-brand-500 bg-white p-2 flex items-center justify-center">
            <img
              src="/tnv-logo.png"
              alt="Tamil Nadu Volunteers"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h4 className="font-bold text-base text-slate-900 dark:text-white">Tamilnadu Volunteers Trust</h4>
            <p className="text-xs text-brand-600 dark:text-brand-400 font-semibold">Chennai, Tamil Nadu</p>
          </div>
        </div>
        <div className="md:col-span-8 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            Created as an educational initiative by Tamilnadu Volunteers Trust, TNV Workshop connects students across Tamil Nadu with accessible, practical workshops and verified skill credentials.
          </p>
          <p>
            The platform works alongside the broader <strong>TNV Volunteer Hub</strong> community to help college students learn, collaborate, and showcase verified course completions.
          </p>
        </div>
      </div>
    </div>
  );
};
