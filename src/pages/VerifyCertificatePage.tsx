import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { dataProvider } from '../lib/dataProvider';
import { useLanguage } from '../context/LanguageContext';
import { getLocalizedStatusLabel } from '../lib/localization';
import {
  CERTIFICATE_DEFAULT_BADGE_TITLE,
  CERTIFICATE_DEFAULT_SIGNATORY_NAME,
  CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
  downloadCertificate,
  formatBatchCertificateDateRange,
  type CertificateData,
  type CertificateLayout,
} from '../lib/certificateGenerator';
import { CertificateRenderer } from '../components/certificates/CertificateRenderer';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Award, CheckCircle2, XCircle, Download, Search, ShieldCheck } from 'lucide-react';
import { CERT_ORGANIZATION_NAME, SITE_NAME } from '../config/brand';
import { usePageTitle } from '../hooks/usePageTitle';

export const VerifyCertificatePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useLanguage();
  usePageTitle(t('verify.title'));
  const [searchId, setSearchId] = useState(id || '');
  const [verifiedCert, setVerifiedCert] = useState<any>(null);
  const [searched, setSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const performVerification = async (certId: string) => {
    if (!certId.trim()) return;
    setIsLoading(true);
    setSearched(true);
    setDownloadError(null);
    try {
      const result = await dataProvider.verifyCertificate(certId.trim());
      setVerifiedCert(result);
    } catch (err) {
      console.error('Error during certificate verification:', err);
      setVerifiedCert(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      setSearchId(id);
      performVerification(id);
    }
  }, [id]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchId.trim()) {
      performVerification(searchId);
    }
  };

  const buildVerifiedCertificateData = (cert: any): CertificateData => {
    const batchDateRange =
      cert.batch_starts_on && cert.batch_ends_on
        ? formatBatchCertificateDateRange(
            cert.batch_starts_on,
            cert.batch_ends_on,
            cert.batch_timezone || 'Asia/Kolkata'
          )
        : null;
    const creditsScore =
      cert.batch_id && cert.credits_earned !== undefined && cert.credits_earned !== null
        ? `${Number(cert.credits_earned)}${
            cert.pass_credits !== undefined && cert.pass_credits !== null
              ? ` (Pass: ${Number(cert.pass_credits)})`
              : ''
          }`
        : null;

    return {
      studentName: cert.student_name || 'Enrolled Student',
      collegeName: cert.college_name || CERT_ORGANIZATION_NAME,
      department: cert.department || '',
      workshopTitle: cert.course_title || cert.workshop_title || `${SITE_NAME} Program`,
      certificateNumber: cert.certificate_number,
      completionDate: cert.completion_date || cert.issue_date,
      issueDate: cert.issue_date,
      overallScore:
        cert.overall_score !== undefined && cert.overall_score !== null
          ? cert.overall_score
          : undefined,
      grade: cert.grade || undefined,
      signatoryName: cert.signatory_name || CERTIFICATE_DEFAULT_SIGNATORY_NAME,
      signatoryTitle: cert.signatory_title || CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
      signatureImageUrl: cert.signature_image_url || null,
      badgeTitle: cert.badge_title || CERTIFICATE_DEFAULT_BADGE_TITLE,
      layout: (cert.layout || 'classic') as CertificateLayout,
      place: cert.place ?? null,
      batchName: cert.batch_name ?? null,
      batchDateRange,
      creditsScore,
      isForceIssued: Boolean(cert.is_force_issued),
      templateFilePath: cert.file_path ?? null,
    };
  };

  const handleDownloadPDF = async () => {
    if (!verifiedCert) return;
    setDownloadError(null);
    setIsDownloading(true);
    try {
      await downloadCertificate(buildVerifiedCertificateData(verifiedCert));
    } catch (err: any) {
      setDownloadError(err?.message || 'Failed to generate certificate PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-16 space-y-8">
      {/* Header */}
      <div className="text-center space-y-3 max-w-xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300 text-xs font-semibold">
          <Award className="w-4 h-4 text-amber-600" />
          <span>{t('verify.badge')}</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t('verify.title')}</h1>
        <p className="text-xs text-slate-500">
          {t('verify.subtitle')}
        </p>
      </div>

      {/* Search Input Box */}
      <form onSubmit={handleSearch} className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5 sm:gap-2">
        <input
          type="text"
          value={searchId}
          onChange={(e) => setSearchId(e.target.value)}
          placeholder={t('verify.placeholder')}
          className="flex-1 min-h-[44px] h-11 px-4 rounded-xl border border-slate-300 bg-white text-base lg:text-sm uppercase font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          required
        />
        <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto" isLoading={isLoading} leftIcon={<Search className="w-4 h-4" />}>
          {t('verify.button')}
        </Button>
      </form>

      {/* Verification Result Display */}
      {searched && (
        <div className="pt-4 animate-in fade-in duration-300">
          {verifiedCert && (verifiedCert.is_valid || verifiedCert.status === 'issued') ? (
            <Card className="border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/60 dark:bg-emerald-950/20 overflow-hidden shadow-lg max-w-2xl mx-auto">
              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-emerald-200/60 dark:border-emerald-800/60 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-300 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-emerald-900 dark:text-emerald-300">
                        {t('verify.officialVerified')}
                      </h3>
                      <p className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                        {verifiedCert.certificate_number}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider">
                    {t('verify.validActive')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="min-w-0">
                    <span className="text-slate-500 block">{t('verify.recipientName')}</span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm break-words">
                      {verifiedCert.student_name || t('common.student')}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-slate-500 block">{t('verify.credentialStatus')}</span>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400 capitalize">
                      {getLocalizedStatusLabel(verifiedCert.status || 'Active', t)}
                    </span>
                  </div>
                  <div className="sm:col-span-2 min-w-0">
                    <span className="text-slate-500 block">{t('verify.courseProgramTitle')}</span>
                    <span className="font-bold text-brand-600 dark:text-brand-400 text-sm break-words">
                      {verifiedCert.course_title || verifiedCert.workshop_title || `${SITE_NAME} Curriculum`}
                    </span>
                  </div>
                  {verifiedCert.batch_name && (
                    <div className="sm:col-span-2 min-w-0">
                      <span className="text-slate-500 block">Cohort Batch</span>
                      <span className="font-bold text-slate-900 dark:text-white text-sm break-words">
                        {verifiedCert.batch_name}
                        {verifiedCert.batch_starts_on && verifiedCert.batch_ends_on
                          ? ` (${formatBatchCertificateDateRange(
                              verifiedCert.batch_starts_on,
                              verifiedCert.batch_ends_on,
                              verifiedCert.batch_timezone || 'Asia/Kolkata'
                            )})`
                          : ''}
                      </span>
                    </div>
                  )}
                  {((verifiedCert.overall_score !== undefined && verifiedCert.overall_score !== null) ||
                  verifiedCert.grade) ? (
                    <div>
                      <span className="text-slate-500 block">{t('verify.overallScoreGrade')}</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {verifiedCert.overall_score !== undefined && verifiedCert.overall_score !== null
                          ? `${verifiedCert.overall_score}%`
                          : ''}
                        {verifiedCert.grade
                          ? verifiedCert.overall_score !== undefined && verifiedCert.overall_score !== null
                            ? ` (${verifiedCert.grade})`
                            : verifiedCert.grade
                          : ''}
                      </span>
                    </div>
                  ) : null}
                  <div>
                    <span className="text-slate-500 block">{t('verify.issueDate')}</span>
                    <span className="font-medium text-slate-900 dark:text-white">{verifiedCert.issue_date}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">{t('verify.signatory')}</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {verifiedCert.signatory_name || CERTIFICATE_DEFAULT_SIGNATORY_NAME}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <CertificateRenderer data={buildVerifiedCertificateData(verifiedCert)} compact />
                </div>

                {downloadError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 font-semibold">
                    {downloadError}
                  </div>
                )}

                <div className="pt-2 flex gap-3">
                  <Button
                    variant="primary"
                    size="md"
                    isLoading={isDownloading}
                    disabled={isDownloading}
                    onClick={() => void handleDownloadPDF()}
                    className="w-full"
                    leftIcon={<Download className="w-4 h-4" />}
                  >
                    {t('verify.downloadOfficialPdf')}
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="border-rose-200 bg-rose-50/30 dark:border-rose-900/60 dark:bg-rose-950/20 max-w-xl mx-auto p-8 text-center space-y-3">
              <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
              <h3 className="font-bold text-base text-rose-900 dark:text-rose-300">{t('verify.invalidTitle')}</h3>
              <p className="text-xs text-rose-700 dark:text-rose-400 max-w-sm mx-auto">
                {t('verify.invalidDesc', { id: searchId })}
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
