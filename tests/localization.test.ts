import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_LANGUAGES,
  formatLocalizedCourseDuration,
  formatLocalizedDuration,
  getAvailableTranslationLanguages,
  getLocalizedArrayField,
  getLocalizedCategoryLabel,
  getLocalizedField,
  getLocalizedLevelLabel,
  getLocalizedLiveCountdown,
  getLocalizedLiveTimingLabel,
  localizeCourse,
  localizeExamQuestion,
  localizeExamination,
  localizeModule,
  normalizeLanguageCode,
  setLocalizedFieldValue,
} from '../src/lib/localization.ts';
import { formatDate, getActiveIntlLocale } from '../src/lib/utils.ts';
import { TRANSLATIONS } from '../src/i18n/translations.ts';

describe('localization & multi-language content support', () => {
  it('supports English, Tamil, Telugu, Malayalam, and Hindi with clean normalization', () => {
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    assert.deepEqual(codes, ['en', 'ta', 'te', 'ml', 'hi']);

    assert.equal(normalizeLanguageCode('TA'), 'ta');
    assert.equal(normalizeLanguageCode(' te '), 'te');
    assert.equal(normalizeLanguageCode('unknown'), 'en');
    assert.equal(normalizeLanguageCode(null), 'en');
  });

  it('provides non-empty translations for every key across all 5 languages', () => {
    const enKeys = Object.keys(TRANSLATIONS.en);
    assert.ok(enKeys.length > 50);

    for (const lang of ['en', 'ta', 'te', 'ml', 'hi'] as const) {
      const dict = TRANSLATIONS[lang];
      assert.ok(dict, `Missing dictionary for ${lang}`);
      for (const key of enKeys) {
        const val = dict[key as keyof typeof dict];
        assert.equal(typeof val, 'string', `Missing string for ${lang}.${key}`);
        assert.ok(val.trim().length > 0, `Empty translation for ${lang}.${key}`);
      }
    }
  });

  it('resolves localized string and option array fields with English fallback', () => {
    const translations = {
      ta: {
        title: 'கிளவுட் கம்ப்யூட்டிங் அடிப்படைகள்',
        options: ['விருப்பம் A', 'விருப்பம் B'],
      },
    };

    assert.equal(
      getLocalizedField('Cloud Basics', translations, 'title', 'ta'),
      'கிளவுட் கம்ப்யூட்டிங் அடிப்படைகள்'
    );
    assert.equal(
      getLocalizedField('Cloud Basics', translations, 'title', 'hi'),
      'Cloud Basics'
    );

    assert.deepEqual(
      getLocalizedArrayField(['Opt 1', 'Opt 2', 'Opt 3'], translations, 'options', 'ta'),
      ['விருப்பம் A', 'விருப்பம் B', 'Opt 3']
    );
    assert.deepEqual(
      getLocalizedArrayField(['Opt 1', 'Opt 2'], translations, 'options', 'ml'),
      ['Opt 1', 'Opt 2']
    );
  });

  it('preserves other language translations when updating a single language field', () => {
    let map = setLocalizedFieldValue({}, 'en', 'title', 'Web Development');
    map = setLocalizedFieldValue(map, 'ta', 'title', 'வலை மேம்பாடு');
    map = setLocalizedFieldValue(map, 'hi', 'title', 'वेब विकास');

    assert.deepEqual(getAvailableTranslationLanguages(map), ['en', 'ta', 'hi']);

    const course = {
      id: 'c1',
      title: 'Web Development',
      description: 'Learn HTML and CSS',
      translations: map,
    };

    assert.equal(localizeCourse(course, 'ta').title, 'வலை மேம்பாடு');
    assert.equal(localizeCourse(course, 'hi').title, 'वेब विकास');
    assert.equal(localizeCourse(course, 'te').title, 'Web Development');
  });

  it('localizes modules, examinations, and exam questions cleanly without dropping metadata', () => {
    const mod = localizeModule(
      {
        id: 'm1',
        title: 'Module 1',
        translations: { te: { title: 'మాడ్యూల్ 1' } },
      },
      'te'
    );
    assert.equal(mod.title, 'మాడ్యూల్ 1');

    const exam = localizeExamination(
      {
        id: 'e1',
        title: 'Final Exam',
        translations: { ml: { title: 'അന്തിമ പരീക്ഷ' } },
      },
      'ml'
    );
    assert.equal(exam.title, 'അന്തിമ പരീക്ഷ');

    const q = localizeExamQuestion(
      {
        id: 'q1',
        question_text: 'What is HTTP?',
        options: ['Protocol', 'Database'],
        translations: {
          ta: {
            question_text: 'HTTP என்றால் என்ன?',
            options: ['நெறிமுறை', 'தரவுத்தளம்'],
          },
        },
      },
      'ta'
    );
    assert.equal(q.question_text, 'HTTP என்றால் என்ன?');
    assert.deepEqual(q.options, ['நெறிமுறை', 'தரவுத்தளம்']);
  });

  it('maintains 100% key and placeholder parity across all supported languages', () => {
    const enDict = TRANSLATIONS.en;
    const enKeys = Object.keys(enDict).sort();
    assert.ok(enKeys.length > 500, 'Expected full multi-portal translation dictionary');

    const extractPlaceholders = (text: string) =>
      Array.from(text.matchAll(/\{(\w+)\}/g), (m) => m[1]).sort();

    for (const lang of ['ta', 'te', 'ml', 'hi'] as const) {
      const langDict = TRANSLATIONS[lang];
      const langKeys = Object.keys(langDict).sort();
      assert.deepEqual(langKeys, enKeys, `Key mismatch detected for ${lang}`);

      for (const key of enKeys) {
        const enVal = enDict[key as keyof typeof enDict];
        const langVal = langDict[key as keyof typeof langDict];
        assert.notEqual(langVal, key, `Raw key leaked in ${lang}.${key}`);
        assert.ok(langVal.trim().length > 0, `Blank value in ${lang}.${key}`);
        assert.deepEqual(
          extractPlaceholders(langVal),
          extractPlaceholders(enVal),
          `Placeholder mismatch in ${lang}.${key}`
        );
      }
    }
  });

  it('translates built-in category, level, duration, live timing, and preserves custom text', () => {
    const makeT = (lang: 'en' | 'ta' | 'hi') => (key: string, vars?: Record<string, unknown>) => {
      const template = TRANSLATIONS[lang][key as keyof typeof TRANSLATIONS.en] ?? key;
      if (!vars) return template;
      return template.replace(/\{(\w+)\}/g, (_m, token) => String(vars[token] ?? ''));
    };

    const tTa = makeT('ta');
    const tHi = makeT('hi');

    assert.equal(getLocalizedCategoryLabel('Cloud Computing', tTa), TRANSLATIONS.ta['category.cloudComputing']);
    assert.equal(getLocalizedCategoryLabel('AI & Machine Learning', tHi), TRANSLATIONS.hi['category.aiMachineLearning']);
    // Custom user-entered category remains untouched
    assert.equal(getLocalizedCategoryLabel('Custom Robotics Track', tTa), 'Custom Robotics Track');

    assert.equal(getLocalizedLevelLabel('beginner', tTa), TRANSLATIONS.ta['level.beginner']);
    assert.equal(getLocalizedLevelLabel('all_levels', tHi), TRANSLATIONS.hi['level.allLevels']);

    assert.equal(formatLocalizedDuration(1, tTa), '1 மணி நேரம்');
    assert.equal(formatLocalizedDuration(24, tTa), '1 நாள்');
    assert.equal(formatLocalizedDuration(48, tTa), '2 நாட்கள்');
    assert.equal(
      formatLocalizedCourseDuration({ duration_hours: 30, duration: '30 hours' }, 'Self-paced', tHi),
      '1 दिन 6 घंटे'
    );

    assert.equal(
      getLocalizedLiveTimingLabel({ status: 'live', label: 'LIVE NOW' }, tTa),
      TRANSLATIONS.ta['liveTiming.liveNow']
    );
    assert.equal(
      getLocalizedLiveCountdown('Opens in 2 days', tTa),
      '2 நாட்களில் தொடங்கும்'
    );
  });

  it('formats dates using the active language locale', () => {
    assert.equal(getActiveIntlLocale('en'), 'en-IN');
    assert.equal(getActiveIntlLocale('ta'), 'ta-IN');
    assert.equal(getActiveIntlLocale('te'), 'te-IN');
    assert.equal(getActiveIntlLocale('ml'), 'ml-IN');
    assert.equal(getActiveIntlLocale('hi'), 'hi-IN');

    const enDate = formatDate('2026-12-25', 'en');
    const taDate = formatDate('2026-12-25', 'ta');
    assert.ok(enDate.includes('2026'));
    assert.ok(taDate.includes('2026'));
    assert.equal(formatDate(null, 'ta'), TRANSLATIONS.ta['common.na']);
  });
});
