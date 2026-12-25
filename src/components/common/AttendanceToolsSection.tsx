import React, { useEffect, useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { Attendance, Course, LiveSession, Profile } from '../../types/database';
import { dataProvider } from '../../lib/dataProvider';
import { mergeLiveAttendanceRecords } from '../../lib/gradingUtils.js';
import { LiveCheckInControlPanel } from './LiveCheckInControlPanel';
import { AttendanceSummaryReportCard } from './AttendanceSummaryReportCard';
import { MeetAttendanceImportModal } from './MeetAttendanceImportModal';
import { Button } from '../ui/Button';

interface AttendanceToolsSectionProps {
  courses: Course[];
  sessions: LiveSession[];
  students: Profile[];
  selectedSession: LiveSession | null;
  courseFilter: string;
  sessionFilter: string;
  adminId?: string;
  refreshTrigger?: number;
  liveSessionId?: string;
  liveAttendanceMap?: Record<string, Attendance['status']>;
  onSessionUpdated: (updated: Partial<LiveSession> & { id: string }) => void;
  onAttendanceImported: (sessionId: string) => Promise<void> | void;
}

export const AttendanceToolsSection: React.FC<AttendanceToolsSectionProps> = ({
  courses,
  sessions,
  students,
  selectedSession,
  courseFilter,
  sessionFilter,
  adminId,
  refreshTrigger = 0,
  liveSessionId,
  liveAttendanceMap,
  onSessionUpdated,
  onAttendanceImported,
}) => {
  const [allRecords, setAllRecords] = useState<Attendance[]>([]);
  const [isImportOpen, setIsImportOpen] = useState(false);

  const loadAllRecords = async () => {
    try {
      const records = await dataProvider.getAttendance(undefined, undefined, adminId);
      setAllRecords(records);
    } catch {
      setAllRecords([]);
    }
  };

  useEffect(() => {
    loadAllRecords();
  }, [adminId, refreshTrigger]);

  const effectiveRecords = useMemo(
    () => mergeLiveAttendanceRecords(allRecords, liveSessionId, liveAttendanceMap),
    [allRecords, liveSessionId, liveAttendanceMap]
  );

  return (
    <div className="space-y-4">
      {selectedSession && (
        <div className="space-y-3">
          <LiveCheckInControlPanel
            session={selectedSession}
            onSessionUpdated={onSessionUpdated}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold text-slate-900 dark:text-white">Google Meet Attendance Sync:</span>{' '}
              Upload the Google Meet CSV or Excel (.xlsx) participant sheet for "{selectedSession.title}" to match emails and preview before saving.
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsImportOpen(true)}
              leftIcon={<Upload className="w-3.5 h-3.5 text-[#1b6b3a]" />}
            >
              Import Meet Attendance
            </Button>
          </div>
        </div>
      )}

      <AttendanceSummaryReportCard
        courses={courses}
        sessions={sessions}
        students={students}
        attendanceRecords={effectiveRecords}
        courseFilter={courseFilter}
        sessionFilter={sessionFilter}
      />

      <MeetAttendanceImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        session={selectedSession}
        enrolledStudents={students}
        onImported={async () => {
          if (selectedSession) {
            await onAttendanceImported(selectedSession.id);
          }
          await loadAllRecords();
        }}
      />
    </div>
  );
};
