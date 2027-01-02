import React, { useEffect, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedCategoryLabel } from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { Course } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  FileText,
  FileCheck2,
  GraduationCap,
  Video,
  FolderGit2,
  Users,
  ArrowLeft,
  BookOpen,
  Clock,
  Layers,
  Award,
  Trophy,
} from 'lucide-react';
import { CourseLeaderboardModal } from '../../components/common/CourseLeaderboardModal';
import { CourseTabNav } from '../../components/common/CourseTabNav';

import { InstructorAssignments } from './Assignments';
import { InstructorSubmissions } from './Submissions';
import { InstructorExaminations } from './Examinations';
import { InstructorLiveSessions } from './LiveSessions';
import { InstructorMaterials } from './Materials';
import { InstructorStudents } from './Students';
import { CourseGradesPanel } from '../../components/common/CourseGradesPanel';

type TabKey = 'assignments' | 'submissions' | 'exams' | 'sessions' | 'materials' | 'students' | 'grades';

const TAB_CONFIG: Array<{ key: TabKey; labelKey: any; icon: React.ElementType }> = [
  { key: 'assignments', labelKey: 'instructor.courseDetail.tabAssignments', icon: FileText },
  { key: 'submissions', labelKey: 'instructor.courseDetail.tabSubmissions', icon: FileCheck2 },
  { key: 'exams', labelKey: 'instructor.courseDetail.tabExams', icon: GraduationCap },
  { key: 'grades', labelKey: 'instructor.courseDetail.tabGrades', icon: Award },
  { key: 'sessions', labelKey: 'instructor.courseDetail.tabSessions', icon: Video },
  { key: 'materials', labelKey: 'instructor.courseDetail.tabMaterials', icon: FolderGit2 },
  { key: 'students', labelKey: 'instructor.courseDetail.tabStudents', icon: Users },
];

export const InstructorCourseDetail: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as TabKey) || 'assignments';
  const [activeTab, setActiveTab] = useState<TabKey>(
    TAB_CONFIG.some((item) => item.key === initialTab) ? initialTab : 'assignments'
  );

  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  useEffect(() => {
    const loadCourse = async () => {
      if (!courseId) return;
      setIsLoading(true);
      try {
        const found = await dataProvider.getCourseById(courseId);
        setCourse(found);
      } catch (err) {
        console.error('Failed to load course details:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadCourse();
  }, [courseId]);

  const handleTabChange = (key: TabKey) => {
    setActiveTab(key);
    setSearchParams({ tab: key });
  };

  if (!courseId) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p>{t('instructor.courseDetail.noCourseId')}</p>
        <Link to="/instructor/dashboard">
          <Button variant="outline" size="sm" className="mt-4">
            {t('instructor.courseDetail.backDashboard')}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Navigation & Course Overview Header */}
      <div className="rounded-3xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            to="/instructor/dashboard"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#1b6b3a] transition-colors w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('instructor.courseDetail.backDashboard')}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsLeaderboardOpen(true)}
              leftIcon={<Trophy className="w-3.5 h-3.5 text-amber-500" />}
            >
              {t('instructor.courseDetail.leaderboardBtn')}
            </Button>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full ${
                course?.is_published
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {course?.is_published ? t('instructor.courseDetail.publishedCourse') : t('status.draft')}
            </span>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {getLocalizedCategoryLabel(course?.category, t)}
            </span>
          </div>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {course?.title ||
              (isLoading ? t('instructor.courseDetail.loadingCourse') : t('instructor.courseDetail.courseMgmt'))}
          </h1>
          {course?.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-3xl line-clamp-2">
              {course.description}
            </p>
          )}
        </div>

        {/* Tab Navigation Bar (Scrollbar-free with responsive More menu) */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <CourseTabNav
            activeKey={activeTab}
            onSelect={(key) => handleTabChange(key as TabKey)}
            items={TAB_CONFIG.map((tab) => ({
              key: tab.key,
              label: t(tab.labelKey),
              icon: tab.icon,
            }))}
          />
        </div>
      </div>

      {/* Tab Panels */}
      <div className="space-y-6">
        {activeTab === 'assignments' && (
          <InstructorAssignments courseId={courseId} />
        )}

        {activeTab === 'submissions' && (
          <InstructorSubmissions courseId={courseId} />
        )}

        {activeTab === 'exams' && (
          <InstructorExaminations courseId={courseId} />
        )}

        {activeTab === 'sessions' && (
          <InstructorLiveSessions courseId={courseId} />
        )}

        {activeTab === 'materials' && (
          <InstructorMaterials courseId={courseId} />
        )}

        {activeTab === 'students' && (
          <InstructorStudents courseId={courseId} />
        )}

        {activeTab === 'grades' && (
          <CourseGradesPanel courseId={courseId} courseTitle={course?.title} />
        )}
      </div>

      <CourseLeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        courseId={courseId}
        courseTitle={course?.title}
      />
    </div>
  );
};
