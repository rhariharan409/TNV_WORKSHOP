import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

const LANGUAGE_TO_INTL_LOCALE: Record<string, string> = {
  en: "en-IN",
  ta: "ta-IN",
  te: "te-IN",
  ml: "ml-IN",
  hi: "hi-IN",
};

const NA_FALLBACK_BY_LANG: Record<string, string> = {
  en: "N/A",
  ta: "கிடையாது",
  te: "లభ్యం కాదు",
  ml: "ലഭ്യമല്ല",
  hi: "लागू नहीं",
};

export function getActiveLocaleCode(langOverride?: string | null): string {
  const raw =
    langOverride ??
    (typeof window !== "undefined"
      ? (() => {
          try {
            return window.localStorage.getItem("tnv-language");
          } catch {
            return null;
          }
        })()
      : null);
  const code = String(raw || "en").trim().toLowerCase();
  return code in LANGUAGE_TO_INTL_LOCALE ? code : "en";
}

export function getActiveIntlLocale(langOverride?: string | null): string {
  return LANGUAGE_TO_INTL_LOCALE[getActiveLocaleCode(langOverride)] || "en-IN";
}

export function formatDate(dateString?: string | null, lang?: string | null): string {
  const code = getActiveLocaleCode(lang);
  if (!dateString) return NA_FALLBACK_BY_LANG[code] || "N/A";
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat(LANGUAGE_TO_INTL_LOCALE[code] || "en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string | null, lang?: string | null): string {
  const code = getActiveLocaleCode(lang);
  if (!dateString) return NA_FALLBACK_BY_LANG[code] || "N/A";
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat(LANGUAGE_TO_INTL_LOCALE[code] || "en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return dateString;
  }
}

export function generateUUID(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function parseGoogleDriveLink(url: string): {
  type: 'file' | 'folder' | 'unknown';
  id: string | null;
  embedUrl: string | null;
  isValid: boolean;
} {
  if (!url || typeof url !== 'string') {
    return { type: 'unknown', id: null, embedUrl: null, isValid: false };
  }
  const trimmed = url.trim();
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) {
    return {
      type: 'folder',
      id: folderMatch[1],
      embedUrl: `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#grid`,
      isValid: true,
    };
  }
  const fileMatch =
    trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/id=([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return {
      type: 'file',
      id: fileMatch[1],
      embedUrl: `https://drive.google.com/file/d/${fileMatch[1]}/preview`,
      isValid: true,
    };
  }
  return { type: 'unknown', id: null, embedUrl: null, isValid: false };
}

export const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim().toLowerCase());
}

/**
 * Validates Google Drive / Docs links per requirement:
 * Accepts only:
 * - https://drive.google.com/file/d/<id>/...
 * - https://drive.google.com/open?id=<id>...
 * - https://docs.google.com/...
 */
export function isValidGoogleDriveUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  const driveFileRegex = /^https:\/\/drive\.google\.com\/file\/d\/[a-zA-Z0-9_-]+(\/.*)?$/i;
  const driveOpenRegex = /^https:\/\/drive\.google\.com\/open\?id=[a-zA-Z0-9_-]+(&.*)?$/i;
  const docsRegex = /^https:\/\/docs\.google\.com\/.+$/i;

  return driveFileRegex.test(trimmed) || driveOpenRegex.test(trimmed) || docsRegex.test(trimmed);
}

export interface CardColorPalette {
  topBorder: string;
  badgeBg: string;
  badgeText: string;
  iconBg: string;
  iconText: string;
  softHeaderBg: string;
}

export const CARD_PALETTE: CardColorPalette[] = [
  {
    topBorder: 'border-t-4 border-t-emerald-600 dark:border-t-emerald-500',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/40',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    softHeaderBg: 'from-emerald-500/10 via-transparent to-transparent',
  },
  {
    topBorder: 'border-t-4 border-t-indigo-600 dark:border-t-indigo-500',
    badgeBg: 'bg-indigo-50 dark:bg-indigo-950/60',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
    iconBg: 'bg-indigo-100 dark:bg-indigo-900/40',
    iconText: 'text-indigo-600 dark:text-indigo-400',
    softHeaderBg: 'from-indigo-500/10 via-transparent to-transparent',
  },
  {
    topBorder: 'border-t-4 border-t-amber-500 dark:border-t-amber-400',
    badgeBg: 'bg-amber-50 dark:bg-amber-950/60',
    badgeText: 'text-amber-800 dark:text-amber-300',
    iconBg: 'bg-amber-100 dark:bg-amber-900/40',
    iconText: 'text-amber-600 dark:text-amber-400',
    softHeaderBg: 'from-amber-500/10 via-transparent to-transparent',
  },
  {
    topBorder: 'border-t-4 border-t-cyan-600 dark:border-t-cyan-500',
    badgeBg: 'bg-cyan-50 dark:bg-cyan-950/60',
    badgeText: 'text-cyan-800 dark:text-cyan-300',
    iconBg: 'bg-cyan-100 dark:bg-cyan-900/40',
    iconText: 'text-cyan-600 dark:text-cyan-400',
    softHeaderBg: 'from-cyan-500/10 via-transparent to-transparent',
  },
  {
    topBorder: 'border-t-4 border-t-rose-500 dark:border-t-rose-400',
    badgeBg: 'bg-rose-50 dark:bg-rose-950/60',
    badgeText: 'text-rose-800 dark:text-rose-300',
    iconBg: 'bg-rose-100 dark:bg-rose-900/40',
    iconText: 'text-rose-600 dark:text-rose-400',
    softHeaderBg: 'from-rose-500/10 via-transparent to-transparent',
  },
  {
    topBorder: 'border-t-4 border-t-purple-600 dark:border-t-purple-500',
    badgeBg: 'bg-purple-50 dark:bg-purple-950/60',
    badgeText: 'text-purple-800 dark:text-purple-300',
    iconBg: 'bg-purple-100 dark:bg-purple-900/40',
    iconText: 'text-purple-600 dark:text-purple-400',
    softHeaderBg: 'from-purple-500/10 via-transparent to-transparent',
  },
];

export function getCardAccent(indexOrKey: number | string = 0): CardColorPalette {
  if (typeof indexOrKey === 'number') {
    return CARD_PALETTE[Math.abs(indexOrKey) % CARD_PALETTE.length];
  }
  let hash = 0;
  for (let i = 0; i < indexOrKey.length; i++) {
    hash = (hash << 5) - hash + indexOrKey.charCodeAt(i);
    hash |= 0;
  }
  return CARD_PALETTE[Math.abs(hash) % CARD_PALETTE.length];
}
