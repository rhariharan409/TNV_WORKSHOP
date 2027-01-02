import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useServerClock } from '../../hooks/useServerClock';
import { dataProvider } from '../../lib/dataProvider';
import { formatBatchDateTime, getBatchCatalogCardState } from '../../lib/batchUtils';
import { getLocalizedLevelLabel, localizeCourse } from '../../lib/localization';
import { LOGO_MARK } from '../../config/brand';
import type { BatchCatalogItem } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  Layers,
  MapPin,
  RefreshCw,
  Search,
  Users,
  Video,
} from 'lucide-react';

export const BatchCoursesPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { serverNowMs } = useServerClock();

  const [items, setItems] = useState<BatchCatalogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [pricingFilter, setPricingFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const loadCatalog = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await dataProvider.getPublicBatchesCatalog();
      setItems(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load batch courses right now.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const levels = useMemo(() => {
    const set = new Set<string>();
    items.forEach((b) => {
      if (b.course?.level) set.add(b.course.level);
    });
    return Array.from(set);
  }, [items]);

  const enrichedItems = useMemo(() => {
    return items.map((batch) => {
      const cardState = getBatchCatalogCardState(batch, batch.seats_used, serverNowMs);
      return { batch, cardState };
    });
  }, [items, serverNowMs]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedItems.filter(({ batch, cardState }) => {
      if (pricingFilter === 'free' && batch.is_paid) return false;
      if (pricingFilter === 'paid' && !batch.is_paid) return false;
      if (levelFilter !== 'all' && (batch.course?.level || '') !== levelFilter) return false;
      if (statusFilter !== 'all') {
        if (statusFilter === 'open' && !['open', 'starts_in'].includes(cardState.chipType)) return false;
        if (statusFilter === 'full' && cardState.chipType !== 'full') return false;
        if (statusFilter === 'closed' && cardState.chipType !== 'closed') return false;
        if (statusFilter === 'running' && cardState.chipType !== 'running') return false;
      }
      if (q) {
        const hay = [
          batch.name,
          batch.course?.title,
          batch.course?.instructor_name,
          batch.course?.category,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedItems, search, pricingFilter, levelFilter, statusFilter]);

  const renderStateChip = (chipType: string, startsInDays?: number) => {
    switch (chipType) {
      case 'starts_in':
        return (
          <Badge variant="success">
            {t('batch.startsInDays', { days: String(startsInDays ?? 1) })}
          </Badge>
        );
      case 'open':
        return <Badge variant="success">{t('batch.open')}</Badge>;
      case 'running':
        return <Badge variant="warning">{t('batch.running')}</Badge>;
      case 'full':
        return <Badge variant="destructive">{t('batch.full')}</Badge>;
      case 'completed':
        return <Badge variant="outline">{t('batch.completed')}</Badge>;
      default:
        return <Badge variant="outline">{t('batch.closed')}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.student.batchCourses')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Structured instructor-led batches with fixed schedules, live classes, and cohort seats.
          </p>
        </div>

        <Link to="/student/my-batches">
          <Button variant="outline" size="sm" leftIcon={<Layers className="w-4 h-4" />}>
            {t('sidebar.student.myBatches')}
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card className="p-4 border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batch, course, or instructor..."
              className="pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={pricingFilter}
              onChange={(e) => setPricingFilter(e.target.value as any)}
              aria-label="Filter by pricing"
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="all">All pricing</option>
              <option value="free">{t('batch.free')}</option>
              <option value="paid">{t('batch.paid')}</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              aria-label="Filter by level"
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="all">All levels</option>
              {levels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {getLocalizedLevelLabel(lvl, t)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by batch state"
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="all">All statuses</option>
              <option value="open">{t('batch.open')}</option>
              <option value="running">{t('batch.running')}</option>
              <option value="full">{t('batch.full')}</option>
              <option value="closed">{t('batch.closed')}</option>
            </select>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <Card className="p-4 border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadCatalog}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            {t('staff.live.retryBtn')}
          </Button>
        </Card>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-72 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-slate-200 dark:border-slate-800">
          <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            No matching batches found
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {items.length === 0
              ? 'No open batches are scheduled yet. Check back soon or browse self-paced courses.'
              : 'Try clearing your search or status filter to view other cohorts.'}
          </p>
          {items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('');
                setPricingFilter('all');
                setLevelFilter('all');
                setStatusFilter('all');
              }}
            >
              Reset filters
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map(({ batch, cardState }) => {
            const displayCourse = batch.course ? localizeCourse(batch.course as any, language) : null;
            const courseTitle = displayCourse?.title || batch.name;
            const enrollmentStatus = batch.caller_enrollment?.status;
            const isConfirmed =
              enrollmentStatus === 'confirmed' || enrollmentStatus === 'completed';

            return (
              <Card
                key={batch.id}
                className="flex flex-col overflow-hidden border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="h-36 bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                  {batch.course?.thumbnail_url ? (
                    <img
                      src={batch.course.thumbnail_url}
                      alt={courseTitle}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#0f4726] to-[#1b6b3a] flex items-center justify-center p-4">
                      <img src={LOGO_MARK} alt="" className="w-14 h-14 opacity-25 object-contain" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {renderStateChip(cardState.chipType, cardState.startsInDays)}
                  </div>

                  <div className="absolute top-3 right-3">
                    <Badge variant={batch.is_paid ? 'warning' : 'success'}>
                      {batch.is_paid
                        ? `${t('batch.paid')} · ₹${Number(batch.price || 0).toLocaleString('en-IN')}`
                        : t('batch.free')}
                    </Badge>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col space-y-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1b6b3a] dark:text-emerald-400">
                      {batch.name}
                    </p>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {courseTitle}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {batch.course?.instructor_name || 'Instructor'} •{' '}
                      {getLocalizedLevelLabel(batch.course?.level || 'Beginner', t)}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-1">
                    <div className="flex items-start gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#1b6b3a] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        {formatBatchDateTime(batch.starts_on, batch.timezone)} —{' '}
                        {formatBatchDateTime(batch.ends_on, batch.timezone)}
                      </span>
                    </div>

                    {(batch.class_days_summary || batch.typical_time_range) && (
                      <div className="flex items-start gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#1b6b3a] dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {[batch.class_days_summary, batch.typical_time_range]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {batch.mode === 'in_person' ? (
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <Video className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="capitalize">
                        {batch.mode.replace('_', ' ')}
                        {batch.venue ? ` · ${batch.venue}` : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <Users className="w-3.5 h-3.5 text-[#1b6b3a] dark:text-emerald-400 shrink-0" />
                      <span>
                        {t('batch.seatsLeftOf', {
                          left: String(cardState.seatsLeft),
                          total: String(batch.seats_total),
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 mt-auto border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    {isConfirmed ? (
                      <Link to={`/student/batches/${batch.id}`} className="w-full">
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full bg-[#1b6b3a] text-white"
                          rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                        >
                          {t('batch.openBatchHome')}
                        </Button>
                      </Link>
                    ) : (
                      <Link to={`/student/batch-courses/${batch.id}`} className="w-full">
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full bg-[#1b6b3a] text-white"
                          rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                        >
                          {enrollmentStatus
                            ? `View (${t(`batch.${enrollmentStatus}` as any)})`
                            : 'View Batch & Enroll'}
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
