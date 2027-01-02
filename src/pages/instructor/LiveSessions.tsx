import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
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
import { Select } from '../../components/ui/Select';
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
  CheckCircle2,
  BookOpen,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

interface InstructorLiveSessionsProps {
  courseId?: string;
}

export const InstructorLiveSessions: React.FC<InstructorLiveSessionsProps> = ({ courseId: propCourseId }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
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
  const [courseId, setCourseId] = useState(propCourseId || '');
  const [scheduledDate, setScheduledDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:30');
  const [meetingLink, setMeetingLink] = useState('');
  const [meetingLinkError, setMeetingLinkError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [platform, setPlatform] = useState('Google Meet');

  const loadData = async () => {
    if (!user) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const assigned = await dataProvider.getInstructorCourses(user.id);
      const filtered = propCourseId ? assigned.filter((c) => c.id === propCourseId) : assigned;
      setCourses(filtered);

      const targetIds = propCourseId ? new Set([propCourseId]) : new Set(assigned.map((c) => c.id));
      const allSessions = await dataProvider.getLiveSessions(propCourseId);
      const scoped = allSessions.filter((s) => s.course_id && targetIds.has(s.course_id));
      setSessions(scoped);

      if (propCourseId) {
        setCourseId(propCourseId);
      } else if (filtered.length > 0 && !courseId) {
        setCourseId(filtered[0].id);
      }
    } catch (err: any) {
      const msg = formatLiveSessionError(err, 'Failed to load instructor live sessions.');
      console.error('Failed to load instructor live sessions:', err);
      setLoadError(msg);
      showToast(msg, 'error', 6000);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, propCourseId]);

  const handleOpenCreateModal = () => {
    setEditingSession(null);
    setTitle('');
    setDescription('');
    setScheduledDate(getLocalDateString());
    setStartTime('18:00');
    setEndTime('19:30');
    setMeetingLink('');
    setMeetingLinkError(null);
    setFormError(null);
    setPlatform('Google Meet');
    if (propCourseId) {
      setCourseId(propCourseId);
    } else if (courses.length > 0 && !courseId) {
      setCourseId(courses[0].id);
    }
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
      setFormError(t('staff.live.errSelectAssignedCourse'));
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
    if (!validLink) return;

    setIsSubmitting(true);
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
        showToast(msg, 'success', 4000);
      } else {
        await dataProvider.createLiveSession({
          title: title.trim(),
          description: description.trim() || undefined,
          course_id: courseId,
          scheduled_date: scheduledDate,
          start_time: startTime,
          end_time: endTime,
          meeting_link: validLink,
          platform: platform.trim() || 'Google Meet',
          instructor_name: user?.full_name || t('role.instructor'),
        });

        const createdTitle = title.trim();
        setTitle('');
        setDescription('');
        setMeetingLink('');
        setMeetingLinkError(null);
        setModalOpen(false);
        const msg = t('staff.live.toastScheduled', { title: createdTitle, course: t('common.course') });
        setSuccessMessage(msg);
        showToast(msg, 'success', 4000);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
      await loadData();
    } catch (err: any) {
      const msg = formatLiveSessionError(
        err,
        editingSession ? t('staff.live.errUpdateFailed') : t('staff.live.errScheduleFailed')
      );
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
      showToast(formatLiveSessionError(err, t('staff.live.errEndFailed')), 'error', 6000);
    } finally {
      setEndingSessionId(null);
    }
  };

  const handleDeleteSession = async (sId: string, sTitle: string) => {
    if (!confirm(t('staff.live.confirmDeleteSession', { title: sTitle }))) return;
    try {
      await dataProvider.deleteLiveSession(sId);
      showToast(t('staff.live.toastDeleted', { title: sTitle }), 'info', 3500);
      await loadData();
    } catch (err: any) {
      showToast(formatLiveSessionError(err, t('staff.live.errDeleteFailed')), 'error', 6000);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Toast Notification */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-800 text-xs font-bold flex items-center gap-2 shadow-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <Video className="w-7 h-7 text-[#1b6b3a]" />
            <span>{t('sidebar.instructor.liveSessions')}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('instructor.live.subtitle')}
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleOpenCreateModal}
          leftIcon={<Plus className="w-4 h-4" />}
          disabled={courses.length === 0}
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

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('instructor.live.kpiTotal')}</span>
            <Video className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">{sessions.length}</div>
          <p className="text-xs text-slate-500">{t('instructor.live.kpiTotalSub')}</p>
        </Card>

        <Card className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('instructor.live.kpiLiveToday')}</span>
            <Calendar className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {sessions.filter((s) => s.scheduled_date === todayStr).length}
          </div>
          <p className="text-xs text-emerald-600 dark:text-emerald-400">{t('instructor.live.kpiTodaySub')}</p>
        </Card>

        <Card className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t('instructor.live.kpiAssignedCourses')}</span>
            <BookOpen className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-3xl font-black text-amber-600 dark:text-amber-400">{courses.length}</div>
          <p className="text-xs text-amber-600 dark:text-amber-400">{t('instructor.live.kpiAssignedSub')}</p>
        </Card>
      </div>

      {/* Sessions Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <Card className="p-12 text-center text-xs text-slate-500 space-y-3">
          <Video className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-semibold text-sm text-slate-700 dark:text-slate-300">
            {t('instructor.live.noSessionsTitle')}
          </p>
          <p className="text-slate-400 max-w-sm mx-auto">
            {t('instructor.live.noSessionsDesc')}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sessions.map((s) => {
            const timing = getLiveSessionTimingState(s);
            const parentCourse = courses.find((c) => c.id === s.course_id);
            const linkValid = isSafeJoinableMeetingUrl(s.meeting_link);

            return (
              <Card
                key={s.id}
                className="p-5 flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                        timing.isLive
                          ? 'bg-rose-100 text-rose-800'
                          : timing.variant === 'brand'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {getLocalizedLiveTimingLabel(timing, t)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(s)}
                        className="text-slate-400 hover:text-brand-600 transition-colors p-1"
                        title={t('staff.live.titleEditSession')}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(s.id, s.title)}
                        className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                        title={t('staff.live.titleCancelSession')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                      {parentCourse?.title || t('instructor.live.assignedCourseFallback')}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                      {s.title}
                    </h3>
                    {s.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{s.description}</p>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatDate(s.scheduled_date)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {s.start_time} - {s.end_time}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/instructor/attendance?course=${s.course_id}&session=${s.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1b6b3a] hover:underline"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{t('instructor.live.markRoster')}</span>
                    </Link>
                    {timing.status !== 'ended' && (
                      <LiveSessionQuickCheckIn
                        session={s}
                        onSessionUpdated={(u) =>
                          setSessions((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...u } : x)))
                        }
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {timing.status !== 'ended' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={endingSessionId === s.id}
                        onClick={() => handleEndSession(s)}
                        leftIcon={<StopCircle className="w-3.5 h-3.5" />}
                        className="text-amber-700 border-amber-200 hover:bg-amber-50 text-xs"
                      >
                        {t('instructor.live.endBtn')}
                      </Button>
                    )}

                    {linkValid ? (
                      <a
                        href={s.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1b6b3a] text-white text-xs font-bold hover:bg-[#14532d] transition-colors"
                      >
                        <span>{t('instructor.live.joinClass')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-amber-300 text-amber-700 text-xs font-bold hover:bg-amber-50"
                      >
                        {t('instructor.live.fixLink')}
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* SCHEDULE / EDIT MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingSession(null);
          setMeetingLinkError(null);
          setFormError(null);
        }}
        title={editingSession ? t('staff.live.modalEditTitle') : t('staff.live.modalCreateTitle')}
      >
        <form onSubmit={handleSaveSession} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('instructor.live.selectCourseLabel')}
            </label>
            <Select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('instructor.live.sessionTitleLabel')}
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('instructor.live.placeholderTitle')}
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
              {t('instructor.live.sessionDescLabel')}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5"
              placeholder={t('instructor.live.sessionDescPlaceholder')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {t('instructor.live.dateLabel')}
              </label>
              <Input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {t('instructor.live.startTimeLabel')}
              </label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {t('instructor.live.endTimeLabel')}
              </label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {t('instructor.live.platformLabel')}
              </label>
              <Select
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
                options={[
                  { value: 'Google Meet', label: t('staff.live.platformGoogleMeet') },
                  { value: 'Zoom', label: t('staff.live.platformZoom') },
                  { value: 'Microsoft Teams', label: t('staff.live.platformMicrosoftTeams') },
                ]}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {t('instructor.live.urlLabel', { platform })}
              </label>
              <Input
                type="text"
                value={meetingLink}
                onChange={(e) => {
                  setMeetingLink(e.target.value);
                  if (meetingLinkError) setMeetingLinkError(null);
                }}
                onBlur={() => {
                  validateMeetingLinkField(meetingLink, platform);
                }}
                error={meetingLinkError || undefined}
                placeholder={
                  platform === 'Zoom'
                    ? 'https://zoom.us/j/123456789?pwd=...'
                    : platform === 'Microsoft Teams'
                      ? 'https://teams.microsoft.com/l/meetup-join/...'
                      : 'https://meet.google.com/abc-defg-hij'
                }
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setModalOpen(false);
                setEditingSession(null);
                setMeetingLinkError(null);
                setFormError(null);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingSession ? t('admin.examModal.saveChangesBtn') : t('instructor.live.publishBroadcastBtn')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
