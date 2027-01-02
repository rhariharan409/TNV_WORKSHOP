import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Award, RefreshCw, ShieldCheck } from 'lucide-react';
import { TopLeftWavyAccent, BottomRightWavyAccent } from '../ui/WavyDecorations';
import {
  CERT_ISSUER_NAME,
  CERT_ORGANIZATION_NAME,
  LOGO_MARK,
} from '../../config/brand';
import {
  CERTIFICATE_DEFAULT_BADGE_TITLE,
  CERTIFICATE_DEFAULT_SIGNATORY_NAME,
  CERTIFICATE_DEFAULT_SIGNATORY_TITLE,
  CERTIFICATE_DEFAULT_SUBTITLE,
  CERTIFICATE_THEMES,
  CertificateData,
  computeCertificateScoreAndGrade,
  normalizeCertificateLayout,
} from '../../lib/certificateGenerator';
import { Logo } from '../common/Logo';
import { renderCertificateOverlayToCanvas } from '../../lib/certificateOverlay';
import { useLanguage } from '../../context/LanguageContext';
import { cn } from '../../lib/utils';

export interface CertificateRendererProps {
  data: CertificateData;
  compact?: boolean;
  className?: string;
}

export const CertificateRenderer: React.FC<CertificateRendererProps> = ({
  data,
  compact = false,
  className,
}) => {
  const { t } = useLanguage();
  const layoutStyle = normalizeCertificateLayout(data.layout);
  const theme = CERTIFICATE_THEMES[layoutStyle];
  const { score, grade } = computeCertificateScoreAndGrade(data.overallScore, data.grade);

  const academyName = (data.organizationName || CERT_ISSUER_NAME).trim();
  const academySubtitle = (data.organizationSubtitle || CERTIFICATE_DEFAULT_SUBTITLE).trim();
  const badgeTitle = (data.badgeTitle || CERTIFICATE_DEFAULT_BADGE_TITLE).trim();
  const studentName = (data.studentName || 'Enrolled Student').trim();
  const collegeInfo = (data.collegeName || CERT_ORGANIZATION_NAME).trim();
  const deptInfo = data.department && data.department.trim() ? `${data.department.trim()}, ` : '';
  const courseTitle = (data.workshopTitle || 'Technical Workshop Program').trim();
  const signatoryName = (data.signatoryName || CERTIFICATE_DEFAULT_SIGNATORY_NAME).trim();
  const signatoryTitle = (data.signatoryTitle || CERTIFICATE_DEFAULT_SIGNATORY_TITLE).trim();

  const [signatureLoadFailed, setSignatureLoadFailed] = useState(false);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const [overlayLoading, setOverlayLoading] = useState(false);
  const [overlayError, setOverlayError] = useState<string | null>(null);
  const usesUploadedOverlay = Boolean(data.requestedTemplateError || (data.templateFilePath && data.templateFilePath.trim()));

  useEffect(() => {
    setSignatureLoadFailed(false);
  }, [data.signatureImageUrl]);

  useEffect(() => {
    if (!usesUploadedOverlay) {
      setOverlayError(null);
      setOverlayLoading(false);
      return;
    }

    if (data.requestedTemplateError) {
      setOverlayError(data.requestedTemplateError);
      setOverlayLoading(false);
      return;
    }

    let cancelled = false;
    setOverlayLoading(true);
    setOverlayError(null);

    const canvasEl = overlayCanvasRef.current;
    if (!canvasEl) {
      setOverlayLoading(false);
      return;
    }

    renderCertificateOverlayToCanvas(
      {
        studentName: data.studentName,
        workshopTitle: data.workshopTitle,
        certificateNumber: data.certificateNumber,
        issueDate: data.issueDate,
        completionDate: data.completionDate,
        overallScore: score,
        grade,
        place: data.place ?? null,
        batchName: data.batchName ?? null,
        batchDateRange: data.batchDateRange ?? null,
        creditsScore: data.creditsScore ?? null,
        templateFilePath: data.templateFilePath,
      },
      canvasEl
    )
      .catch((err: any) => {
        if (!cancelled) {
          setOverlayError(
            err?.message || 'Uploaded certificate template failed to load.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setOverlayLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    usesUploadedOverlay,
    data.requestedTemplateError,
    data.studentName,
    data.workshopTitle,
    data.certificateNumber,
    data.issueDate,
    data.completionDate,
    data.templateFilePath,
    data.place,
    data.batchName,
    data.batchDateRange,
    data.creditsScore,
    score,
    grade,
  ]);

  if (usesUploadedOverlay) {
    return (
      <div
        data-preserve-surface="true"
        className={cn(
          'relative rounded-3xl shadow-2xl overflow-hidden print:shadow-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800',
          className
        )}
      >
        {overlayError ? (
          <div className="p-6 text-xs text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">{t('shared.certRenderer.unableToLoad')}</p>
              <p className="mt-1">{overlayError}</p>
            </div>
          </div>
        ) : (
          <div className="relative w-full">
            {overlayLoading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-50/90 dark:bg-slate-950/80 text-xs font-semibold text-slate-500 gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
                <span>{t('shared.certRenderer.rendering')}</span>
              </div>
            )}
            <canvas ref={overlayCanvasRef} className="w-full h-auto block" />
          </div>
        )}
      </div>
    );
  }

  // Adaptive font classes for very long names / titles so text wraps/shrinks cleanly
  const studentNameClass =
    studentName.length > 44
      ? compact
        ? 'text-sm sm:text-base'
        : 'text-base sm:text-xl'
      : studentName.length > 28
      ? compact
        ? 'text-base sm:text-xl'
        : 'text-lg sm:text-2xl'
      : compact
      ? 'text-xl sm:text-2xl'
      : 'text-2xl sm:text-3xl';

  const courseTitleClass =
    courseTitle.length > 65
      ? compact
        ? 'text-sm sm:text-base'
        : 'text-base sm:text-lg'
      : courseTitle.length > 40
      ? compact
        ? 'text-base sm:text-lg'
        : 'text-lg sm:text-xl'
      : compact
      ? 'text-lg sm:text-xl'
      : 'text-xl sm:text-2xl';

  const courseTitleColorClass =
    layoutStyle === 'executive'
      ? 'text-amber-700'
      : layoutStyle === 'minimalist'
      ? 'text-slate-900'
      : 'text-emerald-700';

  const academyTitleColorClass =
    layoutStyle === 'minimalist' ? 'text-slate-900' : 'text-emerald-800';

  const nameUnderlineColorClass =
    layoutStyle === 'executive'
      ? 'border-amber-600'
      : layoutStyle === 'minimalist'
      ? 'border-slate-900'
      : 'border-emerald-600';

  const pillSurfaceClass =
    layoutStyle === 'executive'
      ? 'bg-amber-50/90 border-amber-200 text-amber-900'
      : layoutStyle === 'minimalist'
      ? 'bg-slate-50 border-slate-300 text-slate-900'
      : 'bg-emerald-50/90 border-emerald-200 text-emerald-800';

  const showSignatureImage = Boolean(data.signatureImageUrl && data.signatureImageUrl.trim()) && !signatureLoadFailed;

  return (
    <div
      data-preserve-surface="true"
      className={cn(
        'relative w-full rounded-[24px] text-center shadow-xl overflow-hidden transition-all duration-300 text-slate-900',
        compact ? 'p-5 sm:p-7' : 'p-6 sm:p-10',
        theme.cardClass,
        className
      )}
    >
      {/* Background Corner Accents by Layout Theme */}
      {layoutStyle === 'classic' && (
        <>
          <TopLeftWavyAccent className={compact ? 'w-28 h-28 sm:w-32 sm:h-32' : 'w-32 h-32 sm:w-44 sm:h-44'} />
          <BottomRightWavyAccent className={compact ? 'w-28 h-28 sm:w-32 sm:h-32' : 'w-32 h-32 sm:w-44 sm:h-44'} />
        </>
      )}

      {layoutStyle === 'modern' && (
        <>
          <div className="pointer-events-none absolute top-0 left-0 w-36 h-24 overflow-hidden z-0">
            <div className="w-40 h-10 bg-emerald-600 -rotate-[35deg] -translate-x-10 -translate-y-2" />
            <div className="w-44 h-3 bg-emerald-400 -rotate-[35deg] -translate-x-8 -translate-y-1" />
          </div>
          <div className="pointer-events-none absolute bottom-0 right-0 w-36 h-24 overflow-hidden z-0">
            <div className="w-40 h-10 bg-emerald-600 -rotate-[35deg] translate-x-6 translate-y-14" />
            <div className="w-44 h-3 bg-emerald-400 -rotate-[35deg] translate-x-2 translate-y-2" />
          </div>
        </>
      )}

      {layoutStyle === 'executive' && (
        <>
          <div className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-amber-500/40 z-0" />
          <div className="pointer-events-none absolute top-0 left-0 w-10 h-10 bg-amber-500 [clip-path:polygon(0_0,100%_0,0_100%)] z-0" />
          <div className="pointer-events-none absolute bottom-0 right-0 w-10 h-10 bg-amber-500 [clip-path:polygon(100%_0,100%_100%,0_100%)] z-0" />
        </>
      )}

      {layoutStyle === 'minimalist' && (
        <>
          <div className="pointer-events-none absolute inset-2.5 rounded-[16px] border border-slate-200 z-0" />
        </>
      )}

      {/* Faint Center Watermark */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none">
        <img
          src={LOGO_MARK}
          alt=""
          aria-hidden="true"
          className={compact ? 'w-60 h-60 object-contain' : 'w-72 h-72 sm:w-80 sm:h-80 object-contain'}
        />
      </div>

      <div className={cn('relative z-10', compact ? 'space-y-3.5' : 'space-y-4 sm:space-y-5')}>
        {/* Top Header: TNV Seal & Academy Title */}
        <div className="flex flex-col items-center justify-center space-y-1.5">
          <Logo
            variant="mark"
            size={compact ? 'md' : 'lg'}
          />
          <div>
            <h2 className={cn('text-lg sm:text-xl font-black tracking-tight', academyTitleColorClass)}>
              {academyName}
            </h2>
            <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-slate-500">
              {academySubtitle}
            </p>
          </div>
        </div>

        {/* Badge Header Title */}
        <div className="py-0.5 px-2">
          <span
            className={cn(
              'inline-block max-w-xl px-4 py-1 rounded-full font-black text-xs uppercase tracking-wide break-words leading-snug',
              theme.badgeClass
            )}
          >
            {badgeTitle}
          </span>
        </div>

        {/* Presentation Lead */}
        <p className="text-xs font-serif italic text-slate-600">
          This is presented to
        </p>

        {/* Student Full Name + Affiliation */}
        <div className="px-2 sm:px-6 space-y-1.5">
          <h3
            className={cn(
              'font-black font-serif uppercase tracking-wider text-slate-900 border-b-2 pb-1.5 inline-block max-w-full px-4 sm:px-8 break-words leading-tight',
              studentNameClass,
              nameUnderlineColorClass
            )}
          >
            {studentName}
          </h3>
          <p className="text-xs text-slate-500 font-medium max-w-xl mx-auto break-words">
            of {deptInfo}
            {collegeInfo}
          </p>
        </div>

        {/* Completion Statement */}
        <p className="max-w-lg mx-auto text-xs text-slate-600 leading-relaxed font-serif px-2">
          for successfully completing the course modules and assessments in
        </p>

        {/* Real Course Name */}
        <div className="px-2 sm:px-6 space-y-1">
          <h4
            className={cn(
              'font-black tracking-tight max-w-2xl mx-auto break-words leading-snug',
              courseTitleClass,
              courseTitleColorClass
            )}
          >
            {courseTitle}
          </h4>
          {data.batchName && data.batchName.trim() && (
            <p className="text-xs font-bold text-slate-700">
              Batch: {data.batchName.trim()}
              {data.batchDateRange && data.batchDateRange.trim()
                ? ` • ${data.batchDateRange.trim()}`
                : ''}
            </p>
          )}
        </div>

        {/* Score / Performance Pill */}
        <div className="px-2">
          <div
            className={cn(
              'inline-flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-4 py-1.5 rounded-xl border text-xs font-black shadow-xs',
              pillSurfaceClass
            )}
          >
            <span>
              Course Progress: {data.isForceIssued && score !== null ? `${score}%` : '100%'}
            </span>
            {data.creditsScore && data.creditsScore.trim() && (
              <>
                <span className="opacity-40">•</span>
                <span>Credits: {data.creditsScore.trim()}</span>
              </>
            )}
            {score !== null && (
              <>
                <span className="opacity-40">•</span>
                <span>Score: {score}%</span>
              </>
            )}
            {data.place && data.place.trim() && (
              <>
                <span className="opacity-40">•</span>
                <span>Place: {data.place.trim()}</span>
              </>
            )}
            {grade !== null && (
              <>
                <span className="opacity-40">•</span>
                <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md text-[10px] border border-amber-200">
                  Grade: {grade}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Signatures & Seal Grid */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-2 items-center text-center">
          {/* Left: Course Template Signatory */}
          <div className="space-y-0.5 min-w-0">
            <div className="h-8 flex items-end justify-center">
              {showSignatureImage ? (
                <img
                  src={data.signatureImageUrl!}
                  alt={`${signatoryName} Signature`}
                  className="h-7 max-w-[140px] object-contain mx-auto"
                  onError={() => setSignatureLoadFailed(true)}
                />
              ) : (
                <span className="font-serif italic font-black text-sm text-slate-800 truncate max-w-[180px]">
                  {signatoryName}
                </span>
              )}
            </div>
            <div className="w-28 border-b border-slate-400 mx-auto" />
            <p className="text-[11px] font-black text-slate-800 break-words px-2">
              {signatoryName}
            </p>
            <p className="text-[9px] text-slate-500 font-medium break-words max-w-[180px] mx-auto leading-tight">
              {signatoryTitle}
            </p>
          </div>

          {/* Center: Gold Medal */}
          <div className="flex flex-col items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-900 flex items-center justify-center shadow-md border-2 border-white">
              <Award className="w-5 h-5 text-slate-900" />
            </div>
            <span className="text-[8px] font-black text-amber-700 mt-0.5 uppercase tracking-tighter">
              VERIFIED
            </span>
          </div>

          {/* Right: Council of Studies */}
          <div className="space-y-0.5 min-w-0">
            <div className="h-8 flex items-end justify-center">
              <span className="font-serif italic font-black text-xs text-slate-800">
                TNV Academic Board
              </span>
            </div>
            <div className="w-28 border-b border-slate-400 mx-auto" />
            <p className="text-[11px] font-black text-slate-800">Council of Studies</p>
            <p className="text-[9px] text-slate-500 font-medium">Tamil Nadu Volunteers</p>
          </div>
        </div>

        {/* Bottom Metadata */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[9px] sm:text-[10px] text-slate-400 font-mono">
          <span>
            Credential ID: <strong className="text-slate-700">{data.certificateNumber}</strong>
          </span>
          <span>
            Issued: <strong className="text-slate-700">{data.issueDate}</strong>
          </span>
          <span
            className={cn(
              'font-semibold flex items-center gap-1',
              courseTitleColorClass
            )}
          >
            <ShieldCheck className="w-3 h-3" /> TNV Verified Registry
          </span>
        </div>
      </div>
    </div>
  );
};
