import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import {
  formatLiveSessionError,
  getLiveSessionTimingState,
  getLocalDateString,
  isSafeJoinableMeetingUrl,
  normalizeAndValidateMeetingLink,
  validateLiveSessionTimeRange,
} from '../../lib/liveSessionUtils';
import { getLocalizedLiveTimingLabel } from '../../lib/localization';
import { LiveSessionQuickCheckIn } from '../../components/common/LiveSessionQuickCheckIn';
import { LiveSession, Course } from '../../types/database';
import { formatDate } from '../../lib/utils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  Plus,
  Video,
  Calendar,
  Clock,
  ExternalLink,
  UserCheck,
  Trash2,
  Pencil,
  StopCircle,
  BookOpen,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export const AdminLiveSessions: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isRestrictedAdmin } = usePermissions();
  const { showToast } = useToast();
  const adminId = isRestrictedAdmin ? user?.id : undefined;
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<LiveSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [endingSessionId, setEndingSessionId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form State
  const todayStr = getLocalDateString();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courseId, setCourseId] = useState('');
  const [scheduledDate, setScheduledDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:30');
  const [meetingLink, setMeetingLink] = useState('');
  const [meetingLinkError, setMeetingLinkError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [platform, setPlatform] = useState('Google Meet');

  const loadData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [sList, allCourses] = await Promise.all([
        dataProvider.getLiveSessions(undefined, adminId, 'self_paced'),
        dataProvider.getCourses({ adminId, deliveryMode: 'self_paced' }),
      ]);

      setSessions(sList);

      // Filter published and active courses
      const published = allCourses.filter(
        (c) => c.is_published && (!c.status || (c.status as string) !== 'archived')
      );
      const activeCourses = published.length > 0 ? published : allCourses;
      setCourses(activeCourses);

      if (activeCourses.length > 0 && !courseId) {
        setCourseId(activeCourses[0].id);
      }
    } catch (err: any) {
      const msg = formatLiveSessionError(err, 'Failed to load live sessions or courses.');
      console.error('Failed to load live sessions or courses:', err);
      setLoadError(msg);
      showToast(msg, 'error', 6000);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, isRestrictedAdmin]);

  const handleOpenCreateModal = () => {
    setEditingSession(null);
    if (courses.length > 0 && !courseId) {
      setCourseId(courses[0].id);
    }
    setTitle('');
    setDescription('');
    setScheduledDate(getLocalDateString());
    setStartTime('18:00');
    setEndTime('19:30');
    setMeetingLink('');
    setMeetingLinkError(null);
    setFormError(null);
    setPlatform('Google Meet');
    setModalOpen(true);
  };

  const handleOpenEditModal = (session: LiveSession) => {
    setEditingSession(session);
    setCourseId(session.course_id);
    setTitle(session.title || '');
    setDescription(session.description || '');
    setScheduledDate(session.scheduled_date || getLocalDateString());
    setStartTime((session.start_time || '18:00').slice(0, 5));
    setEndTime((session.end_time || '19:30').slice(0, 5));
    setMeetingLink(session.meeting_link || '');
    setPlatform(session.platform || 'Google Meet');
    setMeetingLinkError(null);
    setFormError(null);
    setModalOpen(true);
  };

  const validateMeetingLinkField = (linkValue: string, selectedPlatform: string) => {
    const check = normalizeAndValidateMeetingLink(linkValue, selectedPlatform);
    if (!check.valid) {
      setMeetingLinkError(check.error || 'Invalid meeting link.');
      return null;
    }
    setMeetingLink(check.normalizedUrl);
    setMeetingLinkError(null);
    return check.normalizedUrl;
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!courseId) {
      const msg = t('staff.live.errSelectPublishedCourse');
      setFormError(msg);
      showToast(msg, 'warning');
      return;
    }

    if (!title.trim()) {
      setFormError(t('staff.live.errSessionTitleRequired'));
      return;
    }

    const timeValidation = validateLiveSessionTimeRange(scheduledDate, startTime, endTime);
    if (!timeValidation.valid) {
      setFormError(timeValidation.error || t('staff.live.errInvalidTimeRange'));
      return;
    }

    const validLink = validateMeetingLinkField(meetingLink, platform);
    if (!validLink) {
      return;
    }

    const selectedCourse = courses.find((c) => c.id === courseId);

    setIsSubmitting(true);
    setSuccessMessage(null);

    try {
      if (editingSession) {
        await dataProvider.updateLiveSession(editingSession.id, {
          title: title.trim(),
          description: description.trim() || '',
          course_id: courseId,
          scheduled_date: scheduledDate,
          start_time: startTime,
          end_time: endTime,
          meeting_link: validLink,
          platform: platform.trim() || 'Google Meet',
        });
        setModalOpen(false);
        setEditingSession(null);
        const msg = t('staff.live.toastUpdated', { title: title.trim() });
        setSuccessMessage(msg);
        showToast(msg, 'success', 4500);
      } else {
        await dataProvider.createLiveSession({
          title: title.trim(),
          description: description.trim() || t('staff.live.descFallback', { course: selectedCourse?.title || t('common.course') }),
          course_id: courseId,
          scheduled_date: scheduledDate,
          start_time: startTime,
          end_time: endTime,
          meeting_link: validLink,
          platform: platform.trim() || 'Google Meet',
          instructor_name: user?.full_name || t('role.instructor'),
          is_published: true,
          course: selectedCourse,
        });

        setModalOpen(false);
        setMeetingLink('');
        setMeetingLinkError(null);
        const msg = t('staff.live.toastScheduled', { title: title.trim(), course: selectedCourse?.title || t('common.course') });
        setSuccessMessage(msg);
        showToast(msg, 'success', 4500);
      }

      await loadData();
    } catch (err: any) {
      const msg = formatLiveSessionError(
        err,
        editingSession ? t('staff.live.errUpdateFailed') : t('staff.live.errScheduleFailed')
      );
      console.error('Failed to save live session:', err);
      setFormError(msg);
      showToast(msg, 'error', 6000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEndSession = async (session: LiveSession) => {
    if (!confirm(t('staff.live.confirmEndSession', { title: session.title }))) return;
    setEndingSessionId(session.id);
    try {
      const updated = await dataProvider.endLiveSession(session.id, session);
      setSessions((prev) => prev.map((x) => (x.id === session.id ? { ...x, ...updated } : x)));
      showToast(t('staff.live.toastEnded', { title: session.title }), 'success', 4000);
      await loadData();
    } catch (err: any) {
      const msg = formatLiveSessionError(err, t('staff.live.errEndFailed'));
      showToast(msg, 'error', 6000);
    } finally {
      setEndingSessionId(null);
    }
  };

  const handleDeleteSession = async (id: string, sessionTitle: string) => {
    if (confirm(t('staff.live.confirmDeleteSession', { title: sessionTitle }))) {
      try {
        await dataProvider.deleteLiveSession(id);
        showToast(t('staff.live.toastDeleted', { title: sessionTitle }), 'info', 3500);
        await loadData();
      } catch (err: any) {
        showToast(formatLiveSessionError(err, t('staff.live.errDeleteFailed')), 'error', 6000);
      }
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Video className="w-8 h-8 text-brand-600 dark:text-brand-400" />
            {t('staff.live.title')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('staff.live.subtitle')}
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenCreateModal}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          {t('staff.live.scheduleBtn')}
        </Button>
      </div>

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={loadData}>
            {t('staff.live.retryBtn')}
          </Button>
        </div>
      )}

      {/* Success Notification Alert */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 dark:text-emerald-400 text-sm font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Session List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse border border-slate-200 dark:border-slate-700"
              />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <Card className="p-12 text-center text-xs text-slate-500 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
            <Video className="w-10 h-10 mx-auto text-slate-400 mb-3" />
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">
              {t('staff.live.emptyTitle')}
            </h3>
            <p className="text-slate-400 mt-1 max-w-sm mx-auto">
              {t('staff.live.emptyDesc')}
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreateModal}
              className="mt-4"
              leftIcon={<Plus className="w-4 h-4" />}
            >
              {t('staff.live.scheduleBtn')}
            </Button>
          </Card>
        ) : (
          sessions.map((s) => {
            const timing = getLiveSessionTimingState(s);
            const courseTitle = s.course?.title || t('common.course');
            const linkValid = isSafeJoinableMeetingUrl(s.meeting_link);

            return (
              <Card
                key={s.id}
                className="p-6 border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all bg-white dark:bg-slate-900 rounded-2xl"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Live status badge */}
                      {timing.isLive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          <span className="w-2 h-2 rounded-full bg-rose-600" />
                          {t('student.dashboard.liveNow')}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${timing.label === 'Upcoming'
                            ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/50 dark:text-brand-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                        >
                          {getLocalizedLiveTimingLabel(timing, t)}
                        </span>
                      )}

                      {/* Associated Course Badge */}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                        <BookOpen className="w-3 h-3" />
                        {courseTitle}
                      </span>

                      {/* Platform */}
                      <Badge variant="brand">{s.platform || 'Google Meet'}</Badge>

                      <span className="text-[11px] text-slate-400">
                        {t('admin.reports.instructorPrefix', { name: s.instructor_name || t('role.courseInstructor') })}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      {s.title}
                    </h3>

                    {s.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                        {s.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                      <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-brand-600" />
                        {formatDate(s.scheduled_date)}
                      </span>
                      <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                        <Clock className="w-3.5 h-3.5 text-brand-600" />
                        {s.start_time} - {s.end_time}
                      </span>
                      <span className="text-slate-400 font-mono text-[11px] truncate max-w-[200px]">
                        {s.meeting_link}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {timing.status !== 'ended' && (
                      <LiveSessionQuickCheckIn
                        session={s}
                        onSessionUpdated={(u) =>
                          setSessions((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...u } : x)))
                        }
                      />
                    )}
                    {linkValid ? (
                      <a href={s.meeting_link} target="_blank" rel="noreferrer">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                        >
                          {t('staff.live.testLinkBtn')}
                        </Button>
                      </a>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        onClick={() => handleOpenEditModal(s)}
                        className="text-amber-700 border-amber-300"
                      >
                        {t('staff.live.fixLinkBtn')}
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => handleOpenEditModal(s)}
                      leftIcon={<Pencil className="w-3.5 h-3.5" />}
                    >
                      {t('staff.exams.editBtn')}
                    </Button>

                    {timing.status !== 'ended' && (
                      <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        isLoading={endingSessionId === s.id}
                        onClick={() => handleEndSession(s)}
                        leftIcon={<StopCircle className="w-3.5 h-3.5" />}
                        className="text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40 border-amber-200 dark:border-amber-800"
                      >
                        {t('staff.live.endSessionBtn')}
                      </Button>
                    )}

                    <Link to={`/admin/attendance?session=${s.id}`}>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<UserCheck className="w-3.5 h-3.5" />}
                      >
                        {t('staff.live.attendanceBtn')}
                      </Button>
                    </Link>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteSession(s.id, s.title)}
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Schedule / Edit Live Masterclass Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingSession(null);
          setMeetingLinkError(null);
          setFormError(null);
        }}
        title={editingSession ? t('staff.live.modalEditTitle') : t('staff.live.modalCreateTitle')}
        description={t('staff.live.modalDesc')}
        maxWidth="md"
      >
        <form onSubmit={handleSaveSession} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          {/* Associated Course Picker */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              {t('staff.assignments.associatedCourseLabel')}
            </label>
            {courses.length === 0 ? (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{t('staff.live.noCoursesWarning')}</span>
              </div>
            ) : (
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                required
                className="w-full h-11 px-4 rounded-2xl border-none bg-[#eef3f8] dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} {c.is_published ? t('staff.live.publishedActiveTag') : ''}
                  </option>
                ))}
              </select>
            )}
            <p className="text-[10px] text-slate-400 mt-1">
              {t('staff.live.notifyHint')}
            </p>
          </div>

          <Input
            label={t('staff.live.sessionTitleLabel')}
            placeholder={t('staff.live.sessionTitlePlaceholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              {t('staff.live.agendaLabel')}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('staff.live.agendaPlaceholder')}
              className="w-full rounded-2xl border-none bg-[#eef3f8] dark:bg-slate-800 p-3.5 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('staff.live.scheduledDateLabel')}
              type="date"
              min={editingSession ? undefined : todayStr}
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              required
            />

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                {t('staff.live.platformLabel')}
              </label>
              <select
                value={platform}
                onChange={(e) => {
                  const nextPlatform = e.target.value;
                  setPlatform(nextPlatform);
                  if (meetingLink.trim()) {
                    validateMeetingLinkField(meetingLink, nextPlatform);
                  } else {
                    setMeetingLinkError(null);
                  }
                }}
                className="w-full h-11 px-4 rounded-2xl border-none bg-[#eef3f8] dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
              >
                <option value="Google Meet">{t('staff.live.platformGoogleMeet')}</option>
                <option value="Zoom">{t('staff.live.platformZoom')}</option>
                <option value="Microsoft Teams">{t('staff.live.platformMicrosoftTeams')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t('staff.live.startTimeLabel')}
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <Input
              label={t('staff.live.endTimeLabel')}
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>

          <Input
            label={t('staff.live.meetingLinkLabel', { platform })}
            placeholder={
              platform === 'Zoom'
                ? 'https://zoom.us/j/123456789?pwd=...'
                : platform === 'Microsoft Teams'
                  ? 'https://teams.microsoft.com/l/meetup-join/...'
                  : 'https://meet.google.com/abc-defg-hij'
            }
            value={meetingLink}
            onChange={(e) => {
              setMeetingLink(e.target.value);
              if (meetingLinkError) setMeetingLinkError(null);
            }}
            onBlur={() => {
              validateMeetingLinkField(meetingLink, platform);
            }}
            error={meetingLinkError || undefined}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setModalOpen(false);
                setEditingSession(null);
                setMeetingLinkError(null);
                setFormError(null);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              disabled={courses.length === 0}
            >
              {editingSession ? t('admin.settings.saveBtn') : t('staff.live.scheduleMasterclassBtn')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
