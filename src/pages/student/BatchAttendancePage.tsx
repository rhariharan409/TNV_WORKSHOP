import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dataProvider } from '../../lib/dataProvider';
import { supabase } from '../../lib/supabase';
import { formatDate } from '../../lib/utils';
import type { Attendance, BatchEnrollment } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { UserCheck } from 'lucide-react';

export const BatchAttendancePage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [batches, setBatches] = useState<BatchEnrollment[]>([]);
  const [records, setRecords] = useState<Array<Attendance & { live_session?: any }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      setIsLoading(true);
      try {
        const enrs = await dataProvider.getMyBatchEnrollments(user.id);
        const confirmed = enrs.filter((e) => e.status === 'confirmed' || e.status === 'completed');
        setBatches(confirmed);

        const { data } = await supabase
          .from('attendance')
          .select('*, live_session:live_sessions(id, title, scheduled_date, batch_id)')
          .eq('student_id', user.id)
          .order('created_at', { ascending: false });

        const batchRows = (data || []).filter((r: any) => {
          const ls = Array.isArray(r.live_session) ? r.live_session[0] : r.live_session;
          return Boolean(ls?.batch_id);
        });
        setRecords(batchRows as any);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [user?.id]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.student.batchAttendance')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Live session attendance across all your enrolled batches.
          </p>
        </div>
        <Link to="/student/my-batches">
          <Button variant="outline" size="sm">{t('sidebar.student.myBatches')}</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : records.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-slate-200 dark:border-slate-800">
          <UserCheck className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">No batch attendance records yet</p>
          <Link to="/student/my-batches">
            <Button variant="primary" size="sm">{t('sidebar.student.myBatches')}</Button>
          </Link>
        </Card>
      ) : (
        <Card className="divide-y divide-slate-100 dark:divide-slate-800 border-slate-200 dark:border-slate-800">
          {records.map((rec) => {
            const ls = Array.isArray(rec.live_session) ? rec.live_session[0] : rec.live_session;
            const enr = batches.find((b) => b.batch_id === ls?.batch_id);
            return (
              <div key={rec.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">
                    {ls?.title || 'Batch Live Class'}
                  </span>
                  <span className="text-slate-500">
                    {enr?.batch?.name || 'Cohort'} • {formatDate(ls?.scheduled_date || rec.marked_at)}
                  </span>
                </div>
                <Badge
                  variant={
                    rec.status === 'present' || rec.status === 'excused'
                      ? 'success'
                      : rec.status === 'late'
                      ? 'warning'
                      : 'destructive'
                  }
                  className="capitalize"
                >
                  {rec.status}
                </Badge>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
};
