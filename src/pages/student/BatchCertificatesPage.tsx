import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { dataProvider } from '../../lib/dataProvider';
import {
  buildCertificateDataFromRecord,
  downloadCertificate,
} from '../../lib/certificateGenerator';
import { CertificateRenderer } from '../../components/certificates/CertificateRenderer';
import type { AdminSettings, Certificate, CertificateTemplate } from '../../types/database';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Award, Download } from 'lucide-react';

export const BatchCertificatesPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      setIsLoading(true);
      try {
        const [certList, tplList, appSettings] = await Promise.all([
          dataProvider.getStudentBatchCertificates(user.id),
          dataProvider.getCertificateTemplates().catch(() => []),
          dataProvider.getAdminSettings().catch(() => null),
        ]);
        setCerts(certList);
        setTemplates(tplList || []);
        setSettings(appSettings);
      } catch (err: any) {
        showToast(err?.message || 'Unable to load batch certificates.', 'error');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [user?.id, showToast]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('sidebar.student.batchCertificates')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Verified certificates earned from completed cohort batches.
          </p>
        </div>
        <Link to="/student/my-batches">
          <Button variant="outline" size="sm">{t('sidebar.student.myBatches')}</Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      ) : certs.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-slate-200 dark:border-slate-800">
          <Award className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            No batch certificates issued yet
          </p>
          <p className="text-xs text-slate-500">
            Meet your batch credit pass mark and attendance threshold to earn your certificate.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {certs.map((cert) => {
            const tpl =
              templates.find((tp) => tp.id === cert.course?.certificate_template_id) ||
              templates.find((tp) => tp.is_active) ||
              null;
            const data = buildCertificateDataFromRecord(cert, {
              templates,
              explicitTemplate: tpl,
              fallbackStudent: user || undefined,
              adminSettings: settings || undefined,
            });
            return (
              <Card key={cert.id} className="p-6 border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Badge variant="success">{cert.certificate_number}</Badge>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                      {cert.course?.title || 'Batch Course'}
                    </h2>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      className="bg-[#1b6b3a] text-white"
                      leftIcon={<Download className="w-3.5 h-3.5" />}
                      onClick={() => downloadCertificate(data)}
                    >
                      Download PDF
                    </Button>
                    <Link to={`/verify-certificate/${cert.certificate_number}`}>
                      <Button variant="outline" size="sm">Verify</Button>
                    </Link>
                  </div>
                </div>
                <CertificateRenderer data={data} />
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
