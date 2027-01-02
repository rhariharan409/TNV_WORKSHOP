import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Code2, Users2, Target } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { usePageTitle } from '../hooks/usePageTitle';

export const AboutPage: React.FC = () => {
  const { t } = useLanguage();
  usePageTitle(t('aboutPage.badge'));
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Intro */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="brand">{t('aboutPage.badge')}</Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {t('aboutPage.title')}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          {t('aboutPage.subtitle')}
        </p>
      </div>

      {/* Core Principles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="p-6 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400 flex items-center justify-center font-bold">
            <Code2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('aboutPage.p1Title')}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t('aboutPage.p1Desc')}
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center font-bold">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('aboutPage.p2Title')}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t('aboutPage.p2Desc')}
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center font-bold">
            <Users2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('aboutPage.p3Title')}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t('aboutPage.p3Desc')}
          </p>
        </Card>
      </div>

      {/* Organization Overview */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-4 flex flex-col items-center text-center space-y-3">
          <Logo variant="mark" size="xl" />
          <div>
            <h4 className="font-bold text-base text-slate-900 dark:text-white">{t('about.trustName')}</h4>
            <p className="text-xs text-brand-600 dark:text-brand-400 font-semibold">{t('aboutPage.trustLocation')}</p>
          </div>
        </div>
        <div className="md:col-span-8 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            {t('aboutPage.overviewP1')}
          </p>
          <p>
            {t('aboutPage.overviewP2')}
          </p>
        </div>
      </div>
    </div>
  );
};
