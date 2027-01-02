import React, { useMemo, useState } from 'react';
import { BarChart3, Download, ChevronDown, ChevronUp } from 'lucide-react';
import { Attendance, Course, LiveSession, Profile } from '../../types/database';
import { exportToCSV } from '../../lib/csvExport';
import { formatDate } from '../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

interface AttendanceSummaryReportCardProps {
  courses: Course[];
  sessions: LiveSession[];
  students: Profile[];
  attendanceRecords: Attendance[];
  courseFilter: string;
  sessionFilter: string;
}

export const AttendanceSummaryReportCard: React.FC<AttendanceSummaryReportCardProps> = ({
  courses,
  sessions,
  students,
  attendanceRecords,
  courseFilter,
  sessionFilter,
}) => {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  const visibleSessions = useMemo(() => {
    let list = sessions;
    if (courseFilter !== 'all') {
      list = list.filter((s) => s.course_id === courseFilter);
    }
    if (sessionFilter !== 'all') {
      list = list.filter((s) => s.id === sessionFilter);
    }
    return list;
  }, [sessions, courseFilter, sessionFilter]);

  const sessionStats = useMemo(() => {
    const mapBySession = new Map<string, Attendance[]>();
    attendanceRecords.forEach((rec) => {
      const arr = mapBySession.get(rec.live_session_id) || [];
      arr.push(rec);
      mapBySession.set(rec.live_session_id, arr);
    });

    return visibleSessions.map((sess) => {
      const recs = mapBySession.get(sess.id) || [];
      const recMap = new Map<string, Attendance['status']>();
      recs.forEach((r) => recMap.set(r.student_id, r.status));

      let present = 0;
      let late = 0;
      let excused = 0;
      let absent = 0;

      if (students.length > 0) {
        students.forEach((st) => {
          const status = recMap.get(st.id) || 'absent';
          if (status === 'present') present++;
          else if (status === 'late') late++;
          else if (status === 'excused') excused++;
          else absent++;
        });
      } else {
        recs.forEach((r) => {
          if (r.status === 'present') present++;
          else if (r.status === 'late') late++;
          else if (r.status === 'excused') excused++;
          else absent++;
        });
      }

      const denom = students.length > 0 ? students.length : recs.length;
      const rate =
        denom > 0 ? Math.round(((present + excused + 0.5 * late) / denom) * 1000) / 10 : 0;

      const course = courses.find((c) => c.id === sess.course_id);
      return {
        session: sess,
        courseTitle: course?.title || sess.course?.title || 'Course',
        present,
        late,
        excused,
        absent,
        total: denom,
        rate,
      };
    });
  }, [visibleSessions, attendanceRecords, students, courses]);

  const totals = useMemo(() => {
    return sessionStats.reduce(
      (acc, item) => ({
        present: acc.present + item.present,
        late: acc.late + item.late,
        excused: acc.excused + item.excused,
        absent: acc.absent + item.absent,
        total: acc.total + item.total,
      }),
      { present: 0, late: 0, excused: 0, absent: 0, total: 0 }
    );
  }, [sessionStats]);

  const overallRate =
    totals.total > 0
      ? Math.round(((totals.present + totals.excused + 0.5 * totals.late) / totals.total) * 1000) / 10
      : 0;

  const handleExportSummaryCsv = () => {
    const rows = sessionStats.map((item) => ({
      Course: item.courseTitle,
      Live_Session: item.session.title,
      Scheduled_Date: item.session.scheduled_date,
      Start_Time: item.session.start_time,
      End_Time: item.session.end_time,
      Present_Count: item.present,
      Late_Count: item.late,
      Excused_Count: item.excused,
      Absent_Count: item.absent,
      Total_Enrolled: item.total,
      Attendance_Rate_Pct: item.rate,
    }));
    exportToCSV('TNV_Attendance_Summary_Report', rows);
  };

  if (visibleSessions.length === 0) return null;

  return (
    <Card className="p-4 border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#1b6b3a]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
            {t('shared.attSummary.title', { count: sessionStats.length })}
          </h3>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
            {t('shared.attSummary.weightedRate', { rate: overallRate })}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportSummaryCsv}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            {t('shared.attSummary.exportCsvBtn')}
          </Button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <span>{expanded ? t('shared.attSummary.hideBreakdown') : t('shared.attSummary.viewBreakdown')}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* KPI Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900">
          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
            {t('instructor.attendance.present')}
          </span>
          <span className="text-base font-black text-emerald-900 dark:text-emerald-200">
            {totals.present}
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900">
          <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">
            {t('shared.attSummary.lateWeighted')}
          </span>
          <span className="text-base font-black text-amber-900 dark:text-amber-200">
            {totals.late}
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900">
          <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-400 block">
            {t('instructor.attendance.excused')}
          </span>
          <span className="text-base font-black text-blue-900 dark:text-blue-200">
            {totals.excused}
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900">
          <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400 block">
            {t('instructor.attendance.absent')}
          </span>
          <span className="text-base font-black text-rose-900 dark:text-rose-200">
            {totals.absent}
          </span>
        </div>
      </div>

      {expanded && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-[10px] uppercase font-bold text-slate-500">
              <tr>
                <th className="py-2.5 px-3">{t('shared.attSummary.colSession')}</th>
                <th className="py-2.5 px-3">{t('common.course')}</th>
                <th className="py-2.5 px-3">{t('shared.attSummary.colDate')}</th>
                <th className="py-2.5 px-3 text-center">{t('instructor.attendance.present')}</th>
                <th className="py-2.5 px-3 text-center">{t('instructor.attendance.late')}</th>
                <th className="py-2.5 px-3 text-center">{t('instructor.attendance.excused')}</th>
                <th className="py-2.5 px-3 text-center">{t('instructor.attendance.absent')}</th>
                <th className="py-2.5 px-3 text-right">{t('shared.attSummary.colRatePct')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sessionStats.map((item) => (
                <tr key={item.session.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                    {item.session.title}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                    {item.courseTitle}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">
                    {formatDate(item.session.scheduled_date)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold text-emerald-600">{item.present}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-amber-600">{item.late}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-blue-600">{item.excused}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-rose-600">{item.absent}</td>
                  <td className="py-2.5 px-3 text-right font-black text-slate-900 dark:text-white">
                    {item.rate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};
