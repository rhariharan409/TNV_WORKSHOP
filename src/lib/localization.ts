export type SupportedLanguage = 'en' | 'ta' | 'te' | 'ml' | 'hi';

export interface LanguageOption {
  code: SupportedLanguage;
  englishName: string;
  nativeName: string;
  shortLabel: string;
}

export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';
export const LANGUAGE_STORAGE_KEY = 'tnv-language';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', shortLabel: 'EN' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', shortLabel: 'தமிழ்' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', shortLabel: 'తెలుగు' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', shortLabel: 'മലയാളം' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'हिन्दी' },
];

const LANGUAGE_SET = new Set<SupportedLanguage>(['en', 'ta', 'te', 'ml', 'hi']);

export function normalizeLanguageCode(code?: string | null): SupportedLanguage {
  if (!code) return DEFAULT_LANGUAGE;
  const normalized = String(code).trim().toLowerCase() as SupportedLanguage;
  return LANGUAGE_SET.has(normalized) ? normalized : DEFAULT_LANGUAGE;
}

export function getLanguageMeta(code?: string | null): LanguageOption {
  const normalized = normalizeLanguageCode(code);
  return (
    SUPPORTED_LANGUAGES.find((item) => item.code === normalized) || SUPPORTED_LANGUAGES[0]
  );
}

export type TranslationMap = Partial<Record<SupportedLanguage, Record<string, any>>>;

function hasNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function hasNonEmptyStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.some((item) => typeof item === 'string' && item.trim().length > 0);
}

/**
 * Resolves a localized string field from `translations[lang][field]` with clean fallback:
 * selected language -> English base field -> translations.en[field] -> fallback string.
 */
export function getLocalizedField(
  baseValue: string | null | undefined,
  translations: TranslationMap | null | undefined,
  field: string,
  lang: SupportedLanguage,
  fallback = ''
): string {
  const normalizedLang = normalizeLanguageCode(lang);

  if (translations && typeof translations === 'object') {
    const langEntry = translations[normalizedLang];
    if (langEntry && hasNonEmptyString(langEntry[field])) {
      return langEntry[field];
    }
  }

  if (hasNonEmptyString(baseValue)) {
    return baseValue;
  }

  if (translations && typeof translations === 'object') {
    const enEntry = translations.en;
    if (enEntry && hasNonEmptyString(enEntry[field])) {
      return enEntry[field];
    }
  }

  return fallback;
}

/**
 * Resolves an array field (such as quiz/exam options or what_you_will_learn) for a language.
 * Preserves positional indices (falling back per-index to baseArray if a single option is blank).
 */
export function getLocalizedArrayField(
  baseArray: string[] | null | undefined,
  translations: TranslationMap | null | undefined,
  field: string,
  lang: SupportedLanguage
): string[] {
  const normalizedLang = normalizeLanguageCode(lang);
  const safeBase = Array.isArray(baseArray) ? baseArray.map((item) => String(item ?? '')) : [];

  const langEntry = translations && typeof translations === 'object' ? translations[normalizedLang] : null;
  const translatedArr = langEntry?.[field];

  if (!hasNonEmptyStringArray(translatedArr)) {
    return safeBase;
  }

  if (safeBase.length === 0) {
    return translatedArr.map((item: unknown) => String(item ?? ''));
  }

  const maxLen = Math.max(safeBase.length, translatedArr.length);
  const merged: string[] = [];
  for (let i = 0; i < maxLen; i++) {
    const candidate = translatedArr[i];
    if (hasNonEmptyString(candidate)) {
      merged.push(candidate);
    } else if (safeBase[i] !== undefined) {
      merged.push(safeBase[i]);
    }
  }
  return merged;
}

/**
 * Updates `translations` JSONB cleanly for a single authoring language without mutating inputs.
 * When `lang === 'en'`, both the returned base value and `translations.en[field]` are synchronized.
 */
export function setLocalizedFieldValue(
  existingTranslations: TranslationMap | null | undefined,
  lang: SupportedLanguage,
  field: string,
  value: string | string[]
): TranslationMap {
  const normalizedLang = normalizeLanguageCode(lang);
  const next: TranslationMap =
    existingTranslations && typeof existingTranslations === 'object'
      ? { ...existingTranslations }
      : {};

  const currentLangBucket =
    next[normalizedLang] && typeof next[normalizedLang] === 'object'
      ? { ...next[normalizedLang] }
      : {};

  const isEmpty = Array.isArray(value)
    ? !value.some((v) => String(v ?? '').trim().length > 0)
    : String(value ?? '').trim().length === 0;

  if (isEmpty) {
    delete currentLangBucket[field];
  } else {
    currentLangBucket[field] = value;
  }

  if (Object.keys(currentLangBucket).length === 0) {
    delete next[normalizedLang];
  } else {
    next[normalizedLang] = currentLangBucket;
  }

  return next;
}

/**
 * Returns which languages currently have non-empty translated content in a `translations` map.
 */
export function getAvailableTranslationLanguages(
  translations: TranslationMap | null | undefined
): SupportedLanguage[] {
  if (!translations || typeof translations !== 'object') return [];
  const langs: SupportedLanguage[] = [];
  for (const opt of SUPPORTED_LANGUAGES) {
    const bucket = translations[opt.code];
    if (!bucket || typeof bucket !== 'object') continue;
    const hasContent = Object.values(bucket).some((val) =>
      Array.isArray(val) ? hasNonEmptyStringArray(val) : hasNonEmptyString(val)
    );
    if (hasContent) {
      langs.push(opt.code);
    }
  }
  return langs;
}

export function localizeCourse<
  T extends {
    title?: string | null;
    description?: string | null;
    category?: string | null;
    place?: string | null;
    instructor_name?: string | null;
    what_you_will_learn?: string[] | null;
    translations?: TranslationMap | null;
  }
>(course: T, lang: SupportedLanguage): T {
  if (!course || lang === 'en' && !course.translations?.en) return course;
  return {
    ...course,
    title: getLocalizedField(course.title, course.translations, 'title', lang, course.title || ''),
    description: getLocalizedField(
      course.description,
      course.translations,
      'description',
      lang,
      course.description || ''
    ),
    category: getLocalizedField(
      course.category,
      course.translations,
      'category',
      lang,
      course.category || ''
    ),
    place:
      course.place || course.translations?.[lang]?.place
        ? getLocalizedField(course.place, course.translations, 'place', lang, course.place || '')
        : course.place,
    instructor_name: getLocalizedField(
      course.instructor_name,
      course.translations,
      'instructor_name',
      lang,
      course.instructor_name || ''
    ),
    what_you_will_learn: getLocalizedArrayField(
      course.what_you_will_learn,
      course.translations,
      'what_you_will_learn',
      lang
    ),
  };
}

export function localizeModule<
  T extends {
    title?: string | null;
    description?: string | null;
    translations?: TranslationMap | null;
  }
>(mod: T, lang: SupportedLanguage): T {
  if (!mod || (lang === 'en' && !mod.translations?.en)) return mod;
  return {
    ...mod,
    title: getLocalizedField(mod.title, mod.translations, 'title', lang, mod.title || ''),
    description: getLocalizedField(
      mod.description,
      mod.translations,
      'description',
      lang,
      mod.description || ''
    ),
  };
}

export function localizeSession<
  T extends {
    title?: string | null;
    description?: string | null;
    translations?: TranslationMap | null;
  }
>(session: T, lang: SupportedLanguage): T {
  if (!session || (lang === 'en' && !session.translations?.en)) return session;
  return {
    ...session,
    title: getLocalizedField(session.title, session.translations, 'title', lang, session.title || ''),
    description: session.translations?.[lang]?.description
      ? session.translations[lang]!.description
      : session.description,
  };
}

export function localizeExamination<
  T extends {
    title?: string | null;
    description?: string | null;
    instructions?: string | null;
    translations?: TranslationMap | null;
  }
>(exam: T, lang: SupportedLanguage): T {
  if (!exam || (lang === 'en' && !exam.translations?.en)) return exam;
  return {
    ...exam,
    title: getLocalizedField(exam.title, exam.translations, 'title', lang, exam.title || ''),
    description: getLocalizedField(
      exam.description,
      exam.translations,
      'description',
      lang,
      exam.description || ''
    ),
    instructions: getLocalizedField(
      exam.instructions,
      exam.translations,
      'instructions',
      lang,
      exam.instructions || ''
    ),
  };
}

export function localizeExamQuestion<
  T extends {
    question_text?: string | null;
    options?: string[] | null;
    translations?: TranslationMap | null;
  }
>(question: T, lang: SupportedLanguage): T {
  if (!question || (lang === 'en' && !question.translations?.en)) return question;
  return {
    ...question,
    question_text: getLocalizedField(
      question.question_text,
      question.translations,
      'question_text',
      lang,
      question.question_text || ''
    ),
    options: getLocalizedArrayField(
      question.options,
      question.translations,
      'options',
      lang
    ),
  };
}

export function localizeQuizQuestion<
  T extends {
    question_text?: string | null;
    options?: string[] | null;
    expected_answer?: string | null;
    accepted_answers?: string[] | null;
    translations?: TranslationMap | null;
  }
>(question: T, lang: SupportedLanguage): T {
  if (!question || (lang === 'en' && !question.translations?.en)) return question;
  return {
    ...question,
    question_text: getLocalizedField(
      question.question_text,
      question.translations,
      'question_text',
      lang,
      question.question_text || ''
    ),
    options: getLocalizedArrayField(
      question.options,
      question.translations,
      'options',
      lang
    ),
    expected_answer: question.expected_answer
      ? getLocalizedField(
          question.expected_answer,
          question.translations,
          'expected_answer',
          lang,
          question.expected_answer
        )
      : question.expected_answer,
    accepted_answers: question.accepted_answers
      ? getLocalizedArrayField(
          question.accepted_answers,
          question.translations,
          'accepted_answers',
          lang
        )
      : question.accepted_answers,
  };
}

export function getLocalizedRoleLabel(
  role: string | null | undefined,
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  switch (role) {
    case 'master_admin':
      return t('role.master_admin');
    case 'super_admin':
      return t('role.super_admin');
    case 'admin':
      return t('role.admin');
    case 'admin_assistant':
      return t('role.admin_assistant');
    case 'instructor':
      return t('role.instructor');
    case 'student':
    default:
      return t('role.student');
  }
}

const KNOWN_STATUS_KEYS = new Set([
  'approved',
  'verified',
  'evaluated',
  'present',
  'resolved',
  'replied',
  'awaiting_proof',
  'pending_review',
  'payment_pending',
  'payment_verification_pending',
  'pending',
  'under_review',
  'in_progress',
  'open',
  'late',
  'rejected',
  'suspended',
  'absent',
  'timed_out',
  'expired',
  'registered',
  'submitted',
  'excused',
  'active',
  'completed',
  'not_started',
  'draft',
  'published',
  'eligible',
]);

export function getLocalizedStatusLabel(
  status: string | null | undefined,
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  const key = String(status || '').trim().toLowerCase();
  if (KNOWN_STATUS_KEYS.has(key)) {
    return t(`status.${key}`);
  }
  return key.replace(/_/g, ' ');
}

export function getLocalizedEligibilityLabel(
  statusLabel: string | null | undefined,
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  if (statusLabel === 'Eligible') return t('status.eligible');
  if (statusLabel === 'Pending: pass the examination') return t('status.pendingPassExam');
  if (statusLabel === 'Pending: complete all modules') return t('status.pendingCompleteModules');
  return statusLabel || t('status.pendingCompleteModules');
}

const BUILT_IN_CATEGORY_KEY_MAP: Record<string, string> = {
  'cloud computing': 'category.cloudComputing',
  'ai & machine learning': 'category.aiMachineLearning',
  'devops & security': 'category.devopsSecurity',
  'full-stack engineering': 'category.fullStackEngineering',
  'embedded systems': 'category.embeddedSystems',
  workshop: 'category.workshop',
  'technical track': 'category.technicalTrack',
  development: 'category.development',
  'technical workshop': 'category.technicalWorkshop',
  general: 'category.general',
};

export function getLocalizedCategoryLabel(
  category: string | null | undefined,
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  const raw = String(category || '').trim();
  if (!raw) return t('category.workshop');
  const key = BUILT_IN_CATEGORY_KEY_MAP[raw.toLowerCase()];
  return key ? t(key) : raw;
}

const BUILT_IN_LEVEL_KEY_MAP: Record<string, string> = {
  beginner: 'level.beginner',
  intermediate: 'level.intermediate',
  advanced: 'level.advanced',
  all_levels: 'level.allLevels',
  'all levels': 'level.allLevels',
};

export function getLocalizedLevelLabel(
  level: string | null | undefined,
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  const raw = String(level || '').trim();
  if (!raw) return t('level.allLevels');
  const normalized = raw.toLowerCase();
  const key = BUILT_IN_LEVEL_KEY_MAP[normalized];
  if (key) return t(key);
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatLocalizedDuration(
  hoursInput: number,
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  if (!Number.isFinite(hoursInput) || !Number.isInteger(hoursInput) || hoursInput <= 0) {
    return t('duration.zeroHours');
  }
  const days = Math.floor(hoursInput / 24);
  const remHours = hoursInput % 24;
  const parts: string[] = [];
  if (days > 0) {
    parts.push(
      t(days === 1 ? 'duration.daySingular' : 'duration.dayPlural', { count: days })
    );
  }
  if (remHours > 0) {
    parts.push(
      t(remHours === 1 ? 'duration.hourSingular' : 'duration.hourPlural', { count: remHours })
    );
  }
  return parts.join(' ');
}

export function formatLocalizedCourseDuration(
  course: { duration_hours?: number | null; duration?: string | null } | null | undefined,
  fallback: string,
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  if (!course) return fallback;
  const numericHours = Number(course.duration_hours);
  if (Number.isInteger(numericHours) && numericHours > 0) {
    return formatLocalizedDuration(numericHours, t);
  }
  const text = String(course.duration ?? '').trim();
  if (!text) return fallback;
  if (/^\d+$/.test(text)) {
    const parsed = Number(text);
    if (parsed > 0) return formatLocalizedDuration(parsed, t);
  }
  const simpleHoursMatch = text.match(/^(\d+)\s*hours?$/i);
  if (simpleHoursMatch) {
    const parsed = Number(simpleHoursMatch[1]);
    if (Number.isInteger(parsed) && parsed > 0) {
      return formatLocalizedDuration(parsed, t);
    }
  }
  if (/^self[-\s]*paced$/i.test(text)) {
    return t('duration.selfPaced');
  }
  return text;
}

export function getLocalizedLiveTimingLabel(
  timing: { status?: string; label?: string },
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  const raw = String(timing.label || '').trim();
  if (raw === 'Concluded') return t('liveTiming.concluded');
  if (raw === 'Scheduled') return t('liveTiming.scheduled');
  if (raw === 'LIVE NOW') return t('liveTiming.liveNow');
  if (raw === 'Upcoming') return t('liveTiming.upcoming');
  if (timing.status === 'live') return t('liveTiming.liveNow');
  if (timing.status === 'ended') return t('liveTiming.concluded');
  return t('liveTiming.upcoming');
}

export function getLocalizedLiveCountdown(
  countdown: string | null | undefined,
  t: (key: any, varsOrFallback?: any, fallback?: string) => string
): string {
  const raw = String(countdown || '').trim();
  if (!raw) return '';
  if (raw === 'Session Ended') return t('liveTiming.sessionEnded');
  if (raw === 'Concluded') return t('liveTiming.concluded');
  if (raw === 'Scheduled') return t('liveTiming.scheduled');
  if (raw === 'Session in progress') return t('liveTiming.sessionInProgress');

  const dayMatch = raw.match(/^Opens in (\d+) days?$/i);
  if (dayMatch) {
    const days = Number(dayMatch[1]);
    return t(days === 1 ? 'liveTiming.opensInDay' : 'liveTiming.opensInDays', { days });
  }
  const hmMatch = raw.match(/^Opens in (\d+)h (\d+)m$/i);
  if (hmMatch) {
    return t('liveTiming.opensInHoursMins', {
      hours: Number(hmMatch[1]),
      mins: Number(hmMatch[2]),
    });
  }
  const minMatch = raw.match(/^Opens in (\d+) mins?$/i);
  if (minMatch) {
    const mins = Number(minMatch[1]);
    return t(mins === 1 ? 'liveTiming.opensInMin' : 'liveTiming.opensInMins', { mins });
  }
  return raw;
}
