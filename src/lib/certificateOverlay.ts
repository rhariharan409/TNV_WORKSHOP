import { jsPDF } from 'jspdf';
import type { CertificateTemplate } from '../types/database';
import {
  CERT_ISSUER_NAME,
  CERT_ORGANIZATION_NAME,
  LOGO_MARK,
} from "../config/brand.js";
import {
  CERTIFICATE_BASE_DIMENSIONS,
  CERTIFICATE_BASE_POSITIONS,
  drawUploadedTemplateCertificateToPdfDoc,
  formatCompletionDateOneLine,
  formatGradeAndPlaceLine,
  validatePdfRenderableCharacters,
  validateUploadedTemplateDimensions,
} from './certificateBaseLayout.js';

export const DEFAULT_ORGANIZATION_NAME = CERT_ORGANIZATION_NAME;
export const CERTIFICATE_ISSUER_DISPLAY = CERT_ISSUER_NAME;
export const CERTIFICATE_LOGO_PATH = LOGO_MARK;
export const MAX_CERTIFICATE_PDF_BYTES = 1.85 * 1024 * 1024;

export {
  CERTIFICATE_BASE_DIMENSIONS,
  CERTIFICATE_BASE_POSITIONS,
  formatCompletionDateOneLine,
  formatGradeAndPlaceLine,
  validatePdfRenderableCharacters,
  validateUploadedTemplateDimensions,
};

export interface CertificateOverlayPayload {
  studentName: string;
  workshopTitle: string;
  certificateNumber: string;
  issueDate: string;
  completionDate?: string;
  overallScore?: number | string | null;
  grade?: string | null;
  place?: string | null;
  batchName?: string | null;
  batchDateRange?: string | null;
  creditsScore?: string | null;
  templateFilePath?: string | null;
}

export interface ValidatedTemplateFile {
  previewUrl: string;
  width: number;
  height: number;
  ratio: number;
  format: 'PNG' | 'JPEG';
}

export function resolveCourseTemplateWithFallback(
  templates: CertificateTemplate[] = [],
  courseTemplateId?: string | null,
  fallbackTemplate?: CertificateTemplate | null
): CertificateTemplate | null {
  if (courseTemplateId && Array.isArray(templates) && templates.length > 0) {
    const matched = templates.find((t) => t.id === courseTemplateId);
    if (matched) return matched;
  }
  if (fallbackTemplate) {
    return fallbackTemplate;
  }
  if (!Array.isArray(templates) || templates.length === 0) return null;
  // Never fall back to an uploaded 3:2 template when the course chose Default (null)
  return (
    templates.find((t) => !t.file_path && t.is_active) ||
    templates.find((t) => !t.file_path) ||
    null
  );
}

function detectImageFormatFromBytes(bytes: Uint8Array): 'PNG' | 'JPEG' | null {
  if (bytes.length >= 8) {
    if (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      return 'PNG';
    }
  }
  if (bytes.length >= 3) {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'JPEG';
    }
  }
  return null;
}

async function decodeImageDimensionsFromBlob(
  blob: Blob,
  label: string
): Promise<{ width: number; height: number; img: HTMLImageElement }> {
  return await new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      URL.revokeObjectURL(objectUrl);
      if (!width || !height) {
        reject(new Error(`Template image "${label}" has invalid zero dimensions.`));
        return;
      }
      resolve({ width, height, img });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not decode template image "${label}". Only PNG and JPG images are supported.`));
    };
    img.src = objectUrl;
  });
}

/**
 * Validates a local File selected by Admin before saving:
 * - Only PNG and JPG/JPEG allowed (extension + MIME + magic bytes)
 * - Max 10 MB
 * - Aspect ratio must match 3:2 (1536x1024) within +/- 2%
 */
export async function validateTemplateUploadFile(
  file: File
): Promise<ValidatedTemplateFile> {
  const validExt = ['png', 'jpg', 'jpeg'];
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const mime = (file.type || '').toLowerCase();
  const validMime = !mime || mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/jpg';

  if (!validExt.includes(ext) || !validMime) {
    throw new Error('Only PNG and JPG/JPEG template images are accepted.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('File size exceeds the 10MB limit.');
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detectedFormat = detectImageFormatFromBytes(bytes);
  if (!detectedFormat) {
    throw new Error('Invalid image file contents. Only real PNG and JPG/JPEG files are supported.');
  }

  const { width, height } = await decodeImageDimensionsFromBlob(file, file.name);
  const dimCheck = validateUploadedTemplateDimensions(width, height);
  if (!dimCheck.valid) {
    throw new Error(dimCheck.error || 'Template image must have a 3:2 aspect ratio (1536x1024 recommended).');
  }

  const previewUrl = URL.createObjectURL(file);
  return {
    previewUrl,
    width,
    height,
    ratio: dimCheck.ratio,
    format: detectedFormat,
  };
}

interface LoadedTemplateImage {
  bytes: Uint8Array;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

const loadedTemplateImageCache = new Map<string, Promise<LoadedTemplateImage>>();

async function loadUploadedTemplateImage(filePath: string): Promise<LoadedTemplateImage> {
  const cleanPath = (filePath || '').trim();
  if (!cleanPath) {
    throw new Error('Uploaded certificate template URL is missing.');
  }

  const cached = loadedTemplateImageCache.get(cleanPath);
  if (cached && !cleanPath.startsWith('blob:')) {
    try {
      return await cached;
    } catch {
      loadedTemplateImageCache.delete(cleanPath);
    }
  }

  const promise = (async (): Promise<LoadedTemplateImage> => {
    let response: Response;
    try {
      response = await fetch(cleanPath, {
        mode: cleanPath.startsWith('blob:') || cleanPath.startsWith('data:') ? 'same-origin' : 'cors',
      });
    } catch (netErr: any) {
      throw new Error(
        `Failed to fetch uploaded certificate template (${netErr?.message || 'Network or CORS error'}).`
      );
    }

    if (!response.ok) {
      throw new Error(
        `Failed to load certificate template file (HTTP ${response.status} ${response.statusText || ''}).`.trim()
      );
    }

    const bytes = new Uint8Array(await response.arrayBuffer());
    const format = detectImageFormatFromBytes(bytes);
    if (!format) {
      throw new Error('Certificate template file is not a valid PNG or JPG image.');
    }

    const blob = new Blob([bytes], { type: format === 'PNG' ? 'image/png' : 'image/jpeg' });
    const { width, height, img } = await decodeImageDimensionsFromBlob(blob, cleanPath);

    // If raw PNG/JPG exceeds safe email size, compress cleanly on canvas once while keeping sharp text vectors
    if (bytes.byteLength > 1.5 * 1024 * 1024 && typeof document !== 'undefined') {
      const targetW = Math.min(width, CERTIFICATE_BASE_DIMENSIONS.width);
      const targetH = Math.round(targetW * (height / width));
      const c = document.createElement('canvas');
      c.width = targetW;
      c.height = targetH;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const jpegDataUrl = c.toDataURL('image/jpeg', 0.9);
        const b64 = jpegDataUrl.split(',')[1] || '';
        const bin = atob(b64);
        const compressedBytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) compressedBytes[i] = bin.charCodeAt(i);
        return {
          bytes: compressedBytes,
          format: 'JPEG',
          width: targetW,
          height: targetH,
        };
      }
    }

    return { bytes, format, width, height };
  })();

  if (!cleanPath.startsWith('blob:')) {
    loadedTemplateImageCache.set(cleanPath, promise);
  }
  return await promise;
}

/**
 * Generates the uploaded-template PDF using the single shared drawing function
 * (`drawUploadedTemplateCertificateToPdfDoc`) with exact 3:2 dimensions (297x198mm).
 */
export async function generateOverlayCertificatePDF(
  payload: CertificateOverlayPayload
): Promise<jsPDF> {
  if (!payload.templateFilePath || !payload.templateFilePath.trim()) {
    throw new Error('Uploaded certificate template file is missing.');
  }

  const charCheck = validatePdfRenderableCharacters(payload);
  if (!charCheck.valid) {
    throw new Error(charCheck.message || 'Certificate contains characters unsupported by PDF fonts.');
  }

  const image = await loadUploadedTemplateImage(payload.templateFilePath);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [CERTIFICATE_BASE_DIMENSIONS.pageWidthMm, CERTIFICATE_BASE_DIMENSIONS.pageHeightMm],
    compress: true,
  });

  drawUploadedTemplateCertificateToPdfDoc(doc, payload, {
    dataOrBytes: image.bytes,
    format: image.format,
  });

  return doc;
}

let pdfjsReadyPromise: Promise<any> | null = null;

async function getPdfJs(): Promise<any> {
  if (typeof window === 'undefined') {
    throw new Error('Canvas PDF preview requires a browser environment.');
  }
  if (!pdfjsReadyPromise) {
    pdfjsReadyPromise = (async () => {
      const [pdfjsLib, workerUrlMod] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      ]);
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrlMod.default;
      return pdfjsLib;
    })();
  }
  return pdfjsReadyPromise;
}

const canvasRenderTokens = new WeakMap<HTMLCanvasElement, number>();
let nextRenderToken = 1;

/**
 * Renders page 1 of the exact generated PDF onto `<canvas>` via pdfjs-dist so
 * the app preview, PDF download, and emailed PDF match pixel-for-pixel.
 * Uses an isolated offscreen canvas per pdf.js render call so overlapping
 * renders (e.g. React StrictMode or fast template switching) never collide.
 */
export async function renderCertificateOverlayToCanvas(
  payload: CertificateOverlayPayload,
  targetCanvas?: HTMLCanvasElement
): Promise<HTMLCanvasElement> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas preview requires a browser DOM.');
  }

  const token = nextRenderToken++;
  if (targetCanvas) {
    canvasRenderTokens.set(targetCanvas, token);
  }

  const doc = await generateOverlayCertificatePDF(payload);
  const pdfBytes = new Uint8Array(doc.output('arraybuffer'));
  const pdfjsLib = await getPdfJs();
  const pdfDoc = await pdfjsLib.getDocument({ data: pdfBytes }).promise;
  const page = await pdfDoc.getPage(1);

  const baseViewport = page.getViewport({ scale: 1 });
  const targetWidth = CERTIFICATE_BASE_DIMENSIONS.width;
  const scale = targetWidth / Math.max(1, baseViewport.width);
  const viewport = page.getViewport({ scale });

  const renderCanvas = document.createElement('canvas');
  renderCanvas.width = Math.round(viewport.width);
  renderCanvas.height = Math.round(viewport.height);
  const offscreenCtx = renderCanvas.getContext('2d');
  if (!offscreenCtx) {
    throw new Error('Unable to acquire 2D canvas context for certificate preview.');
  }

  offscreenCtx.fillStyle = '#FFFFFF';
  offscreenCtx.fillRect(0, 0, renderCanvas.width, renderCanvas.height);

  await page.render({ canvasContext: offscreenCtx, viewport }).promise;

  if (!targetCanvas) {
    return renderCanvas;
  }

  // Only paint onto targetCanvas if this invocation is still the latest one for it
  if (canvasRenderTokens.get(targetCanvas) === token) {
    targetCanvas.width = renderCanvas.width;
    targetCanvas.height = renderCanvas.height;
    const targetCtx = targetCanvas.getContext('2d');
    if (!targetCtx) {
      throw new Error('Unable to acquire 2D canvas context for certificate preview.');
    }
    targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    targetCtx.drawImage(renderCanvas, 0, 0);
  }

  return targetCanvas;
}
