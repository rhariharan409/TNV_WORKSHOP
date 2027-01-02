import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../context/PermissionsContext';
import { dataProvider } from '../../lib/dataProvider';
import { formatBatchDateTime } from '../../lib/batchUtils';
import type { Batch } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Layers, Users, Calendar } from 'lucide-react';

export interface BatchAdminSectionPageProps {
  title: string;
  description: string;
}

export const BatchAdminSectionPage: React.FC<BatchAdminSectionPageProps> = ({
  title,
  description,
}) => {
  const { user } = useAuth();
  const { isSuperAdmin } = usePermissions();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const rows = await dataProvider.getBatches({
          adminId: isSuperAdmin ? undefined : user?.id,
          isSuperAdmin,
        });
        setBatches(rows);
      } catch {
        setBatches([]);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [user?.id, isSuperAdmin]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {title}
          </h1>
          <p className="text-xs text-slate-500 mt-1">{description}</p>
        </div>

        <Link to="/admin/paid-enrollments">
          <Button variant="outline" size="sm">Batch Payment Approvals</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : batches.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-slate-200 dark:border-slate-800">
          <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No batches configured in your scope yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Batch creation and full console controls for this section will arrive in the upcoming Admin Batch phase.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batches.map((b) => (
            <Card key={b.id} className="p-5 border-slate-200 dark:border-slate-800 space-y-2.5">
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
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {b.seats_total} seats
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
