import type { jsPDF } from 'jspdf';

export type CertificateLayoutType = 'classic' | 'modern' | 'executive' | 'minimalist';

export declare const CERTIFICATE_BASE_DIMENSIONS: {
  width: number;
  height: number;
  aspectRatio: number;
  aspectTolerance: number;
  pageWidthMm: number;
  pageHeightMm: number;
};

export interface CertificateFixedFieldSpec {
  key: 'studentName' | 'courseName' | 'completionDate' | 'gradeAndPlace' | 'certificateNumber';
  label: string;
  xPct: number;
  yPct: number;
  maxWidthPct: number;
  fontFamily: string;
  fontStyle: string;
  initialFontSizePt: number;
  minFontSizePt: number;
  colorRgb: [number, number, number];
}

export declare const CERTIFICATE_BASE_POSITIONS: Record<
  CertificateFixedFieldSpec['key'],
  CertificateFixedFieldSpec
>;

export declare const CERTIFICATE_DEFAULT_ACADEMY_NAME: string;
export declare const CERTIFICATE_DEFAULT_SUBTITLE: string;
export declare const CERTIFICATE_DEFAULT_BADGE_TITLE: string;
export declare const CERTIFICATE_DEFAULT_SIGNATORY_NAME: string;
export declare const CERTIFICATE_DEFAULT_SIGNATORY_TITLE: string;

export declare const CERTIFICATE_THEMES: Record<
  CertificateLayoutType,
  {
    id: CertificateLayoutType;
    label: string;
    cardClass: string;
    badgeClass: string;
    titleColorHex: [number, number, number];
    academyColorHex: [number, number, number];
    borderPrimaryHex: [number, number, number];
    borderSecondaryHex: [number, number, number];
    badgeBgHex: [number, number, number];
    badgeBorderHex: [number, number, number];
    badgeTextHex: [number, number, number];
    underlineHex: [number, number, number];
    pillBgHex: [number, number, number];
    pillBorderHex: [number, number, number];
    pillTextHex: [number, number, number];
    hasWavyCorners: boolean;
  }
>;

export declare function resolveCourseTemplateWithFallback(
  templates?: any[],
  courseTemplateId?: string | null,
  fallbackTemplate?: any | null
): any | null;

export declare function normalizeCertificateLayout(layout?: string | null): CertificateLayoutType;
export declare function computeCertificateScoreAndGrade(
  overallScore?: number | string | null,
  explicitGrade?: string | null
): { score: number | null; grade: string | null };

export declare function validateCertificateData(data: Record<string, any>): {
  valid: boolean;
  errors: string[];
};

export declare function formatBatchCertificateDateRange(
  startsOn?: string | null,
  endsOn?: string | null,
  timezone?: string | null
): string;

export declare function formatGradeAndPlaceLine(
  grade?: string | null,
  place?: string | null,
  creditsScore?: string | null
): string;

export declare function formatCompletionDateOneLine(dateStr?: string | null): string;

export declare function validateUploadedTemplateDimensions(
  width: number,
  height: number
): {
  valid: boolean;
  ratio: number;
  expectedRatio: number;
  deviationPct: number;
  error: string | null;
};

export declare function isWinAnsiSupportedChar(ch: string): boolean;

export declare function validatePdfRenderableCharacters(data: Record<string, any>): {
  valid: boolean;
  invalidFields: Array<{ field: string; value: string; badChars: string }>;
  message: string | null;
};

export declare function fitPdfSingleLineFontSize(
  doc: jsPDF,
  text: string,
  maxWidthMm: number,
  initialPt: number,
  minPt: number
): number;

export declare function drawUploadedTemplateCertificateToPdfDoc(
  doc: jsPDF,
  data: Record<string, any>,
  templateImage: { dataOrBytes: string | Uint8Array; format: 'PNG' | 'JPEG' }
): jsPDF;

export declare function drawDefaultCertificateToPdfDoc(
  doc: jsPDF,
  data: Record<string, any>,
  assets?: { logoDataUrl?: string | null; signatureDataUrl?: string | null }
): jsPDF;
