import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { dataProvider } from '../../lib/dataProvider';
import { formatBatchDateTime } from '../../lib/batchUtils';
import type { AdminBatchApplicantsResponse, AdminBatchWithStats } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Calendar, Layers, Users } from 'lucide-react';

export const InstructorBatchesPage: React.FC = () => {
  const { t } = useLanguage();
  const [batches, setBatches] = useState<AdminBatchWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRoster, setSelectedRoster] = useState<AdminBatchApplicantsResponse | null>(null);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const list = await dataProvider.adminGetBatchesWithStats();
        setBatches(list);
      } catch {
        setBatches([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const handleViewRoster = async (batchId: string) => {
    setIsLoadingRoster(true);
    try {
      const res = await dataProvider.adminGetBatchApplicants(batchId);
      setSelectedRoster(res);
    } finally {
      setIsLoadingRoster(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.instructor.myBatches')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            View assigned batch cohorts, dates, and student rosters.
          </p>
        </div>
        <Link to="/instructor/paid-enrollments">
          <Button variant="outline" size="sm">Paid Enrollments</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : batches.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-slate-200 dark:border-slate-800">
          <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No assigned batches yet
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batches.map((b) => (
            <Card key={b.id} className="p-5 border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#1b6b3a] dark:text-emerald-400">
                    {b.name}
                  </p>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {b.course?.title || 'Batch Course'}
                  </h2>
                </div>
                <Badge variant="outline" className="capitalize">{b.status}</Badge>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatBatchDateTime(b.starts_on, b.timezone)}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                  <Users className="w-3.5 h-3.5 text-[#1b6b3a]" />
                  {b.seats_used} / {b.seats_total} seats • Pass {b.pass_credits} cr
                </span>
              </div>
              <div className="pt-2 flex justify-end border-t border-slate-100 dark:border-slate-800">
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={isLoadingRoster}
                  onClick={() => handleViewRoster(b.id)}
                >
                  View Roster ({b.total_enrollments})
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedRoster)}
        onClose={() => setSelectedRoster(null)}
        title={`Roster: ${selectedRoster?.batch.name || ''}`}
      >
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {selectedRoster?.applicants.length === 0 ? (
            <p className="py-6 text-center text-slate-500">No students enrolled yet.</p>
          ) : (
            selectedRoster?.applicants.map((row) => (
              <div key={row.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{row.student?.full_name}</p>
                  <p className="text-slate-500">{row.student?.email}</p>
                </div>
                <Badge variant={row.status === 'confirmed' ? 'success' : 'outline'} className="capitalize">
                  {row.status}
                  {row.waitlist_position ? ` #${row.waitlist_position}` : ''}
                </Badge>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
};
