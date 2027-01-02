import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { usePermissions } from '../../context/PermissionsContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import { MeetAttendanceImportModal } from '../../components/common/MeetAttendanceImportModal';
import type {
  AdminBatchApplicantsResponse,
  AdminBatchCreditsOverview,
  AdminBatchWithStats,
  Attendance,
  LiveSession,
  Profile,
} from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { CheckCircle2, Clock, RefreshCw, Upload, UserCheck, XCircle } from 'lucide-react';

export const AdminBatchAttendancePage: React.FC = () => {
  const { t } = useLanguage();
  const { can, isSuperAdmin } = usePermissions();
  const { showToast } = useToast();

  const canMark = isSuperAdmin || can('batches.attendance');

  const [batches, setBatches] = useState<AdminBatchWithStats[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [roster, setRoster] = useState<AdminBatchApplicantsResponse | null>(null);
  const [overview, setOverview] = useState<AdminBatchCreditsOverview | null>(null);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, Attendance['status']>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isImportOpen, setIsImportOpen] = useState(false);

  const loadBatchContext = useCallback(
    async (explicitBatchId?: string) => {
      setIsLoading(true);
      try {
        const batchList = await dataProvider.adminGetBatchesWithStats();
        setBatches(batchList);

        const targetBatchId =
          explicitBatchId && batchList.some((b) => b.id === explicitBatchId)
            ? explicitBatchId
            : selectedBatchId && batchList.some((b) => b.id === selectedBatchId)
            ? selectedBatchId
            : batchList[0]?.id || '';
        setSelectedBatchId(targetBatchId);

        if (!targetBatchId) {
          setLiveSessions([]);
          setRoster(null);
          setOverview(null);
          return;
        }

        // Filter existing live_sessions strictly to this batch's batch_id
        const [allSessions, batchRoster, batchOverview] = await Promise.all([
          dataProvider.getLiveSessions(undefined, undefined, 'all'),
          dataProvider.adminGetBatchApplicants(targetBatchId),
          dataProvider.adminGetBatchCreditsOverview(targetBatchId),
        ]);

        const filteredSessions = allSessions.filter((s) => s.batch_id === targetBatchId);
        setLiveSessions(filteredSessions);
        setRoster(batchRoster);
        setOverview(batchOverview);

        const nextSessionId =
          selectedSessionId && filteredSessions.some((s) => s.id === selectedSessionId)
            ? selectedSessionId
            : filteredSessions[0]?.id || '';
        setSelectedSessionId(nextSessionId);

        if (nextSessionId) {
          const recs = await dataProvider.getAttendance(nextSessionId);
          const map: Record<string, Attendance['status']> = {};
          recs.forEach((r) => {
            map[r.student_id] = r.status;
          });
          setAttendanceMap(map);
        } else {
          setAttendanceMap({});
        }
      } catch (err: any) {
        showToast(err?.message || 'Unable to load batch attendance.', 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [selectedBatchId, selectedSessionId, showToast]
  );

  useEffect(() => {
    loadBatchContext();
  }, [loadBatchContext]);

  const handleSelectSession = async (lsId: string) => {
    setSelectedSessionId(lsId);
    if (!lsId) {
      setAttendanceMap({});
      return;
    }
    const recs = await dataProvider.getAttendance(lsId);
    const map: Record<string, Attendance['status']> = {};
    recs.forEach((r) => {
      map[r.student_id] = r.status;
    });
    setAttendanceMap(map);
  };

  const handleMarkStatus = async (studentId: string, status: Attendance['status']) => {
    if (!selectedSessionId || !canMark) return;
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
    try {
      await dataProvider.markAttendance(selectedSessionId, studentId, status, 'Marked in batch attendance');
      showToast('Attendance updated and credits recalculated.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update attendance.', 'error');
    }
  };

  const handleDecideExcuse = async (excuseId: string, decision: 'approved' | 'rejected') => {
    try {
      await dataProvider.adminDecideBatchExcuse(excuseId, decision);
      showToast(`Excuse ${decision} and credits updated.`, 'success');
      await loadBatchContext(selectedBatchId);
    } catch (err: any) {
      showToast(err?.message || 'Failed to process excuse request.', 'error');
    }
  };

  const confirmedStudents: Profile[] = (roster?.applicants || [])
    .filter((a) => a.status === 'confirmed' || a.status === 'completed')
    .map((a) => a.student as Profile)
    .filter(Boolean);

  const selectedSession = liveSessions.find((s) => s.id === selectedSessionId) || null;
  const excuses = overview?.excuses || [];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.admin.batchAttendance')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Mark attendance, import Google Meet logs, and review student excuse requests (credits update automatically).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadBatchContext(selectedBatchId)}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
          {selectedSession && canMark && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsImportOpen(true)}
              leftIcon={<Upload className="w-3.5 h-3.5" />}
            >
              Import Meet Attendance
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
        <Select
          label="Batch"
          value={selectedBatchId}
          onChange={(e) => loadBatchContext(e.target.value)}
        >
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} — {b.course?.title || ''}
            </option>
          ))}
        </Select>

        <Select
          label="Batch Live Class Session"
          value={selectedSessionId}
          onChange={(e) => handleSelectSession(e.target.value)}
        >
          {liveSessions.length === 0 ? (
            <option value="">No live classes in this batch</option>
          ) : (
            liveSessions.map((ls) => (
              <option key={ls.id} value={ls.id}>
                {ls.title} ({ls.scheduled_date} {ls.start_time})
              </option>
            ))
          )}
        </Select>
      </Card>

      {isLoading ? (
        <div className="h-52 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Student Attendance Roster */}
          <Card className="lg:col-span-8 p-5 border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#1b6b3a]" />
                <span>Cohort Roster ({confirmedStudents.length})</span>
              </h2>
            </div>

            {!selectedSession ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Select or schedule a live class session for this batch first.
              </p>
            ) : confirmedStudents.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No confirmed students in this batch yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {confirmedStudents.map((stu) => {
                  const status = attendanceMap[stu.id] || 'absent';
                  return (
                    <div key={stu.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{stu.full_name}</p>
                        <p className="text-slate-500">{stu.email}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(['present', 'late', 'absent', 'excused'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={!canMark}
                            onClick={() => handleMarkStatus(stu.id, st)}
                            className={`px-2.5 py-1.5 rounded-lg font-bold capitalize border transition-colors ${
                              status === st
                                ? st === 'present'
                                  ? 'bg-[#1b6b3a] text-white border-[#1b6b3a]'
                                  : st === 'late'
                                  ? 'bg-amber-500 text-white border-amber-500'
                                  : st === 'excused'
                                  ? 'bg-sky-600 text-white border-sky-600'
                                  : 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Excuse Requests Panel */}
          <Card className="lg:col-span-4 p-5 border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>Excuse Requests ({excuses.length})</span>
            </h2>

            {excuses.length === 0 ? (
              <p className="text-xs text-slate-500">No excuse requests submitted for this batch.</p>
            ) : (
              <div className="space-y-3 text-xs">
                {excuses.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{ex.student_name}</p>
                        <p className="text-[11px] text-slate-500">{ex.item_title}</p>
                      </div>
                      <Badge
                        variant={
                          ex.status === 'approved'
                            ? 'success'
                            : ex.status === 'rejected'
                            ? 'destructive'
                            : 'warning'
                        }
                        className="capitalize"
                      >
                        {ex.status}
                      </Badge>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{ex.reason}</p>
                    {ex.status === 'pending' && canMark && (
                      <div className="flex gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleDecideExcuse(ex.id, 'approved')}
                          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDecideExcuse(ex.id, 'rejected')}
                          leftIcon={<XCircle className="w-3.5 h-3.5 text-rose-500" />}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <MeetAttendanceImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        session={selectedSession}
        enrolledStudents={confirmedStudents}
        onImported={async () => {
          if (selectedBatchId) {
            await dataProvider.recalculateBatchCredits(selectedBatchId);
          }
          await loadBatchContext(selectedBatchId);
        }}
      />
    </div>
  );
};
