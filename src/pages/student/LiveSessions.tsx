import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { getLocalizedLiveCountdown, localizeCourse } from '../../lib/localization';
import { dataProvider } from '../../lib/dataProvider';
import { matchesDeliveryMode } from '../../lib/batchUtils';
import {
  formatLiveSessionError,
  getLiveSessionTimingState,
  isSafeJoinableMeetingUrl,
} from '../../lib/liveSessionUtils';
import { LiveSessionCheckInBox } from '../../components/student/LiveSessionCheckInBox';
import { LiveSession, Attendance, CourseEnrollment, NotesRequest } from '../../types/database';
import { formatDate } from '../../lib/utils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  Video,
  Calendar,
  Clock,
  ExternalLink,
  CheckCircle2,
  Lock,
  Radio,
  BookOpen,
  Sparkles,
  AlertCircle,
  FileText,
  Send,
} from 'lucide-react';

export const LiveSessions: React.FC = () => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed'>('upcoming');
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [notesRequests, setNotesRequests] = useState<NotesRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);

  // Notes Request Modal State
  const [selectedSessionForNotes, setSelectedSessionForNotes] = useState<LiveSession | null>(null);
  const [notesMessage, setNotesMessage] = useState('');
  const [isSubmittingNotes, setIsSubmittingNotes] = useState(false);
  const [notesSuccessMsg, setNotesSuccessMsg] = useState('');

  // Update clock every 10 seconds for real-time unlock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const loadData = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const [sList, enrs, aList, nList] = await Promise.all([
        dataProvider.getLiveSessions(),
        dataProvider.getStudentCourseEnrollments(user.id),
        dataProvider.getAttendance(undefined, user.id),
        dataProvider.getNotesRequests(user.id),
      ]);

      const spEnrs = enrs.filter((e) => matchesDeliveryMode(e, 'self_paced'));
      setEnrollments(spEnrs);
      setAttendanceRecords(aList);
      setNotesRequests(nList);

      // Strictly scope sessions to self-paced courses the student is actually enrolled in
      const enrolledCourseIds = new Set(spEnrs.map((e) => e.course_id).filter(Boolean));
      const studentSessions = sList.filter(
        (s) => enrolledCourseIds.has(s.course_id) && matchesDeliveryMode(s, 'self_paced')
      );
      setSessions(studentSessions);
    } catch (err) {
      const msg = formatLiveSessionError(err, 'Failed to load live sessions.');
      console.error('Failed to load student live sessions:', err);
      setLoadError(msg);
      showToast(msg, 'error', 6000);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const getAttendanceFor = (sessionId: string) =>
    attendanceRecords.find((a) => a.live_session_id === sessionId);

  const getNoteRequestFor = (sessionId: string) =>
    notesRequests.find((r) => r.live_session_id === sessionId);

  // Join Live Session handler: validate URL & enrollment, log joined_at BEFORE opening meeting link
  const handleJoinLiveSession = async (session: LiveSession) => {
    if (!user?.id) return;

    const currentTiming = getLiveSessionTimingState(session, new Date());
    if (currentTiming.status === 'ended') {
      showToast(t('student.live.endedToast'), 'warning', 4500);
      await loadData();
      return;
    }

    if (!isSafeJoinableMeetingUrl(session.meeting_link)) {
      showToast(
        t('student.live.invalidLinkToast'),
        'error',
        6000
      );
      return;
    }

    setJoiningSessionId(session.id);

    try {
      await dataProvider.logLiveSessionJoin(session.id, user.id);

      // Refresh attendance records
      const updatedAttendance = await dataProvider.getAttendance(undefined, user.id);
      setAttendanceRecords(updatedAttendance);
    } catch (err: any) {
      const errMsg = formatLiveSessionError(err, 'Could not record join attendance.');
      console.warn('Could not log session join automatically:', errMsg);
      const lower = errMsg.toLowerCase();
      // Hard-block only when authorization or session state explicitly forbids joining
      if (
        lower.includes('already ended') ||
        lower.includes('only enrolled students') ||
        lower.includes('only approved enrolled students') ||
        lower.includes('session not found')
      ) {
        showToast(errMsg, 'error', 6000);
        setJoiningSessionId(null);
        return;
      }
      showToast(
        t('student.live.autoLogWarnToast', { msg: errMsg }),
        'warning',
        6000
      );
    } finally {
      setJoiningSessionId(null);
    }

    // Open validated meeting link in new tab
    window.open(session.meeting_link, '_blank', 'noopener,noreferrer');
  };

  const handleOpenNotesModal = (session: LiveSession) => {
    setSelectedSessionForNotes(session);
    setNotesMessage(`I would like to request the presentation slides, source code, and comprehensive session notes for "${session.title}".`);
    setNotesSuccessMsg('');
  };

  const handleSubmitNotesRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionForNotes || !user?.id || !notesMessage.trim()) return;

    setIsSubmittingNotes(true);
    try {
      await dataProvider.submitNotesRequest({
        student_id: user.id,
        live_session_id: selectedSessionForNotes.id,
        course_id: selectedSessionForNotes.course_id,
        session_title: selectedSessionForNotes.title,
        course_title: selectedSessionForNotes.course?.title,
        message: notesMessage.trim(),
      });

      setNotesSuccessMsg(t('student.live.notesSuccessMsg'));
      const updatedList = await dataProvider.getNotesRequests(user.id);
      setNotesRequests(updatedList);
      setTimeout(() => {
        setSelectedSessionForNotes(null);
        setNotesSuccessMsg('');
      }, 1500);
    } catch (err: any) {
      showToast(formatLiveSessionError(err, 'Failed to submit notes request.'), 'error', 6000);
    } finally {
      setIsSubmittingNotes(false);
    }
  };

  // Split sessions into Upcoming & Completed tabs
  const upcomingSessions = sessions.filter((s) => {
    const timing = getLiveSessionTimingState(s, currentTime);
    return timing.status !== 'ended';
  });

  const completedSessions = sessions.filter((s) => {
    const timing = getLiveSessionTimingState(s, currentTime);
    return timing.status === 'ended';
  });

  const displayedSessions = activeTab === 'upcoming' ? upcomingSessions : completedSessions;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <Radio className="w-8 h-8 text-brand-600 dark:text-brand-400" />
          {t('student.live.title')}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {t('student.live.subtitle')}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'upcoming'
              ? 'bg-[#1b6b3a] text-white shadow-sm ring-2 ring-[#1b6b3a]/20'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>{t('student.live.upcomingTab')}</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
              activeTab === 'upcoming'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {upcomingSessions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('completed')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'completed'
              ? 'bg-[#1b6b3a] text-white shadow-sm ring-2 ring-[#1b6b3a]/20'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{t('student.live.completedTab')}</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
              activeTab === 'completed'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {completedSessions.length}
          </span>
        </button>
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

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse border border-slate-200 dark:border-slate-700"
            />
          ))}
        </div>
      ) : displayedSessions.length === 0 ? (
        <Card className="p-12 text-center text-xs text-slate-500 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-2xl">
          <Video className="w-10 h-10 mx-auto text-slate-400 mb-3" />
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">
            {activeTab === 'upcoming'
              ? t('student.live.emptyUpcomingTitle')
              : t('student.live.emptyCompletedTitle')}
          </h3>
          <p className="text-slate-400 mt-1 max-w-sm mx-auto">
            {activeTab === 'upcoming'
              ? t('student.live.emptyUpcomingDesc')
              : t('student.live.emptyCompletedDesc')}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {displayedSessions.map((s) => {
            const att = getAttendanceFor(s.id);
            const noteReq = getNoteRequestFor(s.id);
            const timing = getLiveSessionTimingState(s, currentTime);
            const isLive = timing.status === 'live';
            const isEnded = timing.status === 'ended';
            const courseTitle = s.course ? localizeCourse(s.course, language).title : t('common.course');

            return (
              <Card
                key={s.id}
                className={`p-6 transition-all border rounded-2xl ${
                  isLive
                    ? 'border-brand-500 bg-brand-50/20 dark:bg-brand-950/20 ring-2 ring-brand-500/30 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Live Indicator */}
                      {isLive ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300">
                          <span className="w-2 h-2 rounded-full bg-rose-600" />
                          {t('student.dashboard.liveNow')}
                        </span>
                      ) : isEnded ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          {t('student.live.sessionCompletedBadge')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                          <Clock className="w-3 h-3" />
                          {getLocalizedLiveCountdown(timing.countdown, t)}
                        </span>
                      )}

                      {/* Course Badge */}
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                        <BookOpen className="w-3 h-3" />
                        {courseTitle}
                      </span>

                      {/* Platform */}
                      <Badge variant="brand">{s.platform || 'Google Meet'}</Badge>

                      {/* Attendance Badge */}
                      {att && (
                        att.status === 'present' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> {t('student.live.attPresent')}
                          </span>
                        ) : att.status === 'late' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            <Clock className="w-3.5 h-3.5" /> {t('student.live.attLate')}
                          </span>
                        ) : att.status === 'excused' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> {t('student.live.attExcused')}
                          </span>
                        ) : att.joined_at && (s.require_check_in_code ?? true) ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            <Clock className="w-3.5 h-3.5" /> {t('student.live.attJoinedCode')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                            {t('student.live.attAbsent')}
                          </span>
                        )
                      )}

                      {/* Notes Status Badge */}
                      {noteReq && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/40 px-2 py-0.5 rounded-full border border-brand-200 dark:border-brand-800">
                          <FileText className="w-3 h-3" />
                          {noteReq.status === 'fulfilled' ? t('student.live.notesDelivered') : t('student.live.notesRequested')}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {s.title}
                    </h3>

                    {s.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-2xl">
                        {s.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                        <Calendar className="w-4 h-4 text-brand-600" />
                        {formatDate(s.scheduled_date)}
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                        <Clock className="w-4 h-4 text-brand-600" />
                        {s.start_time} - {s.end_time}
                      </span>
                      <span>{t('student.courseView.instructorLine', { name: s.instructor_name || t('role.instructor') })}</span>
                    </div>

                    {/* Participation / Notes Action Row */}
                    <div className="text-[11px] pt-1">
                      {isLive ? (
                        <div className="space-y-2">
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                            {(s.require_check_in_code ?? true)
                              ? t('student.live.joinCodeHint')
                              : t('student.live.joinAutoHint')}
                          </span>
                          {user?.id && (
                            <LiveSessionCheckInBox
                              session={s}
                              studentId={user.id}
                              attendance={att}
                              isLive={isLive}
                              onCheckedIn={async () => {
                                const updated = await dataProvider.getAttendance(undefined, user.id);
                                setAttendanceRecords(updated);
                              }}
                            />
                          )}
                        </div>
                      ) : !isEnded ? (
                        <div className="space-y-2">
                          <span className="text-slate-400 flex items-center gap-1">
                            <Lock className="w-3 h-3" /> {t('student.live.lockedScheduleHint', { time: s.start_time })}
                          </span>
                          {user?.id && (
                            <LiveSessionCheckInBox
                              session={s}
                              studentId={user.id}
                              attendance={att}
                              isLive={false}
                              onCheckedIn={async () => {
                                const updated = await dataProvider.getAttendance(undefined, user.id);
                                setAttendanceRecords(updated);
                              }}
                            />
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 pt-1">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleOpenNotesModal(s)}
                            leftIcon={<FileText className="w-3.5 h-3.5" />}
                            className="bg-[#1b6b3a] hover:bg-[#15542d] text-white font-bold text-xs"
                          >
                            {noteReq ? t('student.live.requestMoreNotes') : t('student.live.requestNotesBtn')}
                          </Button>
                          {noteReq?.admin_reply && (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              {t('student.live.instructorReply')} &quot;{noteReq.admin_reply}&quot;
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Join / Request Notes Button */}
                  <div className="shrink-0 flex flex-col items-start sm:items-end gap-2">
                    {isLive ? (
                      <Button
                        variant="primary"
                        size="md"
                        onClick={() => handleJoinLiveSession(s)}
                        isLoading={joiningSessionId === s.id}
                        rightIcon={<ExternalLink className="w-4 h-4" />}
                        className="bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-lg shadow-brand-600/20 px-6 py-2.5 text-xs"
                      >
                        {t('student.live.joinMeetBtn')}
                      </Button>
                    ) : isEnded ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleOpenNotesModal(s)}
                        leftIcon={<FileText className="w-3.5 h-3.5" />}
                        className="bg-[#1b6b3a] hover:bg-[#15542d] text-white font-bold text-xs shadow-sm"
                      >
                        {t('student.live.requestNotesBtn')}
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled
                        leftIcon={<Lock className="w-3.5 h-3.5" />}
                        className="opacity-60 cursor-not-allowed text-xs font-semibold"
                      >
                        {t('student.live.lockedBtn', { time: s.start_time })}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Request Notes Modal */}
      <Modal
        isOpen={Boolean(selectedSessionForNotes)}
        onClose={() => setSelectedSessionForNotes(null)}
        title={t('student.live.notesModalTitle')}
        description={t('student.live.notesModalDesc')}
        maxWidth="md"
      >
        {selectedSessionForNotes && (
          <form onSubmit={handleSubmitNotesRequest} className="space-y-4 text-xs">
            {notesSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{notesSuccessMsg}</span>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">{t('instructor.attendance.liveSessionLabel')}:</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedSessionForNotes.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('student.live.courseTrackLabel')}</span>
                <span className="font-semibold text-brand-600 dark:text-brand-400">
                  {selectedSessionForNotes.course ? localizeCourse(selectedSessionForNotes.course, language).title : t('common.course')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('role.instructor')}:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {selectedSessionForNotes.instructor_name || t('role.instructor')}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                {t('student.live.notesNeedLabel')}
              </label>
              <textarea
                rows={4}
                value={notesMessage}
                onChange={(e) => setNotesMessage(e.target.value)}
                placeholder={t('student.live.notesNeedPlaceholder')}
                className="w-full rounded-2xl border-none bg-[#eef3f8] dark:bg-slate-800 p-3.5 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1b6b3a]"
                required
              ></textarea>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedSessionForNotes(null)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSubmittingNotes}
                rightIcon={<Send className="w-3.5 h-3.5" />}
                className="bg-[#1b6b3a] hover:bg-[#15542d] text-white font-bold"
              >
                {t('student.live.sendRequestBtn')}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
