import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getLocalizedCategoryLabel, localizeCourse } from '../../lib/localization';
import { usePermissions } from '../../context/PermissionsContext';
import { dataProvider } from '../../lib/dataProvider';
import { Course } from '../../types/database';
import { LOGO_MARK } from '../../config/brand';
import { formatDate, cn, getCardAccent } from '../../lib/utils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  Plus,
  BookOpen,
  Edit,
  Trash2,
  CheckCircle2,
  Globe,
  Lock,
  Sparkles,
  AlertTriangle,
  Award,
  Trophy,
} from 'lucide-react';
import { CourseLeaderboardModal } from '../../components/common/CourseLeaderboardModal';

export const AdminCourses: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { isFullAdmin, isRestrictedAdmin } = usePermissions();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [publishedExamCourseIds, setPublishedExamCourseIds] = useState<Set<string>>(new Set());
  const [existingExamCourseIds, setExistingExamCourseIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'main' | 'published'>(
    searchParams.get('tab') === 'published' ? 'published' : 'main'
  );
  const [notification, setNotification] = useState<string | null>(null);
  const [leaderboardCourse, setLeaderboardCourse] = useState<Course | null>(null);

  const switchTab = (tab: 'main' | 'published') => {
    setActiveTab(tab);
    setSearchParams(tab === 'published' ? { tab: 'published' } : {});
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const loadData = async () => {
    if (!user) return;
    setIsLoading(true);
    // Super / Master admins see all courses; regular admins see only course_admins courses
    const isSuperAdmin = isFullAdmin;
    const adminId = isRestrictedAdmin ? user.id : undefined;
    const [cList, eList] = await Promise.all([
      dataProvider.getCourses({ adminId, isSuperAdmin, deliveryMode: 'all' }),
      dataProvider.getExaminations(undefined, adminId, true),
    ]);
    setCourses(cList);
    const existingIds = new Set(eList.map((e) => e.course_id).filter(Boolean) as string[]);
    const pubCourseIds = new Set(eList.filter((e) => e.is_published).map((e) => e.course_id).filter(Boolean) as string[]);
    setExistingExamCourseIds(existingIds);
    setPublishedExamCourseIds(pubCourseIds);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user?.id, isFullAdmin, isRestrictedAdmin]);

  const handleTogglePublish = async (course: Course) => {
    if (!user) return;
    setActionLoading(course.id);
    const isCurrentlyPublished =
      Boolean(course.is_published) || String(course.status || '').trim().toLowerCase() === 'published';

    try {
      if (isCurrentlyPublished) {
        await dataProvider.unpublishCourse(course.id);
        showNotification(`"${course.title}" unpublished and moved back to Main Course Section.`);
        switchTab('main');
      } else {
        await dataProvider.publishCourse(course.id, user.id);
        // Ensure any configured examination for this course is published so enrolled students can take it
        try {
          const courseExams = await dataProvider.getExaminations(course.id);
          for (const ex of courseExams) {
            if (!ex.is_published) {
              await dataProvider.publishExamination(ex.id, true).catch(async () => {
                await dataProvider.updateExamination(ex.id, { is_published: true }).catch(() => {});
              });
            }
          }
        } catch {}
        showNotification(t('admin.courses.bannerPublished', { title: course.title }));
        switchTab('published');
      }
      await loadData();
    } catch (err: any) {
      alert(t('admin.courses.alertTogglePublishErr', { error: err.message }));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteCourse = async (id: string, title: string) => {
    if (confirm(t('admin.courses.confirmDeleteCourse', { title }))) {
      setActionLoading(id);
      try {
        await dataProvider.deleteCourse(id);
        showNotification(t('admin.courses.bannerDeleted', { title }));
        await loadData();
      } catch (err: any) {
        alert(t('admin.courses.alertDeleteCourseErr', { error: err.message }));
      } finally {
        setActionLoading(null);
      }
    }
  };

  const mainDraftCourses = courses.filter((c) => {
    const status = String(c.status || '').trim().toLowerCase();
    return c.is_published === false || status === 'draft';
  });
  const publishedCourses = courses.filter((c) => Boolean(c.is_published));
  const currentList = activeTab === 'main' ? mainDraftCourses : publishedCourses;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('admin.courses.title')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('admin.courses.subtitle')}
          </p>
        </div>

        <Link to="/admin/courses/create">
          <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
            {t('admin.courses.createCourse')}
          </Button>
        </Link>
      </div>

      {/* Floating Action / Feedback Notification */}
      {notification && (
        <div className="p-3.5 rounded-xl bg-brand-green-tint border border-brand-200 text-brand-green-dark dark:bg-brand-950/80 dark:border-brand-800 dark:text-brand-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-300">
          <CheckCircle2 className="w-4 h-4 text-brand-green shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Course Section Switching Buttons */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => switchTab('main')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'main'
              ? 'bg-brand-green text-white shadow-sm ring-2 ring-brand-green/20'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{t('admin.courses.tabMain')}</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
              activeTab === 'main'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {mainDraftCourses.length}
          </span>
        </button>

        <button
          onClick={() => switchTab('published')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'published'
              ? 'bg-brand-green text-white shadow-sm ring-2 ring-brand-green/20'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{t('admin.courses.tabPublished')}</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
              activeTab === 'published'
                ? 'bg-brand-yellow text-slate-900'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {publishedCourses.length}
          </span>
        </button>
      </div>

      {/* Courses Grid View */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"></div>
          ))}
        </div>
      ) : currentList.length === 0 ? (
        <Card className="p-12 text-center space-y-4 border-slate-200 dark:border-slate-800">
          {activeTab === 'main' ? (
            <>
              <div className="w-12 h-12 rounded-2xl bg-brand-green-tint text-brand-green mx-auto flex items-center justify-center font-bold">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {t('admin.courses.noDraftTitle')}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {publishedCourses.length > 0
                  ? t('admin.courses.noDraftPublishedDesc', { count: publishedCourses.length })
                  : t('admin.courses.noDraftEmptyDesc')}
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <Link to="/admin/courses/create">
                  <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                    {t('admin.courses.createNowBtn')}
                  </Button>
                </Link>
                {publishedCourses.length > 0 && (
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('published')} leftIcon={<Globe className="w-4 h-4" />}>
                    {t('admin.courses.viewPublishedBtn', { count: publishedCourses.length })}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-brand-yellow-tint text-amber-800 mx-auto flex items-center justify-center font-bold">
                <Globe className="w-6 h-6 text-brand-yellow" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {t('admin.courses.noPublishedTitle')}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {t('admin.courses.noPublishedDesc')}
              </p>
              <div className="pt-2">
                <Button variant="primary" size="sm" onClick={() => setActiveTab('main')} leftIcon={<BookOpen className="w-4 h-4" />}>
                  {t('admin.courses.goToMainBtn')}
                </Button>
              </div>
            </>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {currentList.map((rawCourse, idx) => {
            const course = localizeCourse(rawCourse, language);
            const isPublished = Boolean(course.is_published);
            const isProcessing = actionLoading === course.id;
            const accent = getCardAccent(course.category || idx);

            return (
              <Card
                key={course.id}
                className={cn(
                  "hover-card overflow-hidden flex flex-col justify-between border-slate-200 dark:border-slate-800 shadow-sm",
                  accent.topBorder
                )}
              >
                <div>
                  <div className="relative h-48 w-full bg-slate-50 dark:bg-slate-900 overflow-hidden flex items-center justify-center p-3 border-b border-slate-100 dark:border-slate-800">
                    <img
                      src={
                        course.thumbnail_url ||
                        LOGO_MARK
                      }
                      alt={course.title}
                      className="w-full h-full object-contain max-h-40 transition-transform duration-300 hover:scale-105"
                    />
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <Badge variant={course.is_paid ? 'warning' : 'outline'} className="font-bold shadow-xs bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs">
                        {course.is_paid ? t('admin.courses.paidBadge', { price: course.price || 0 }) : t('admin.courses.freeBadge')}
                      </Badge>
                      <Badge variant={isPublished ? 'success' : 'warning'} className="font-bold shadow-xs uppercase">
                        {isPublished ? t('status.published') : t('status.draft')}
                      </Badge>
                    </div>
                    {course.category && (
                      <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-sm px-2.5 py-1 rounded-lg text-white font-bold text-[11px]">
                        {getLocalizedCategoryLabel(course.category, t)}
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-1">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {course.description || '—'}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0 space-y-3">
                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span>{t('admin.courses.curriculumLabel')}</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {t('admin.courses.modulesSessionsCount', { modules: course.modules_count || 0, sessions: course.sessions_count || 0 })}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>{t('admin.courses.enrolledStudentsLabel')}</span>
                      <span className="font-bold text-brand-green dark:text-emerald-400">
                        {t('admin.courses.activeStudentsCount', { count: course.enrolled_count || 0 })}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>{t('admin.courses.createdOnLabel')}</span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {formatDate(course.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Link to={`/admin/courses/create?id=${course.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          <Edit className="w-3.5 h-3.5 mr-1" /> {t('admin.courses.editCourseBtn')}
                        </Button>
                      </Link>
                      <Link to={`/admin/courses/${course.id}/grades`}>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Award className="w-3.5 h-3.5 text-[#1b6b3a]" />}
                        >
                          {t('admin.courses.gradesBtn')}
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLeaderboardCourse(course)}
                        leftIcon={<Trophy className="w-3.5 h-3.5 text-amber-500" />}
                        title={t('admin.courses.leaderboardBtn')}
                      >
                        {t('admin.courses.leaderboardBtn')}
                      </Button>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant={isPublished ? 'outline' : 'primary'}
                        size="sm"
                        className="flex-1 font-bold"
                        disabled={isProcessing}
                        onClick={() => handleTogglePublish(course)}
                        leftIcon={isPublished ? <Lock className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                      >
                        {isPublished ? t('admin.courses.unpublishBtn') : t('admin.courses.publishBtn')}
                      </Button>

                      <button
                        onClick={() => handleDeleteCourse(course.id, course.title)}
                        disabled={isProcessing}
                        className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors border border-rose-200 dark:border-rose-900"
                        title={t('admin.courses.titleDeleteCourse')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <CourseLeaderboardModal
        isOpen={Boolean(leaderboardCourse)}
        onClose={() => setLeaderboardCourse(null)}
        courseId={leaderboardCourse?.id}
        courseTitle={leaderboardCourse?.title}
      />
    </div>
  );
};
