import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_LANGUAGES,
  getAvailableTranslationLanguages,
  getLocalizedArrayField,
  getLocalizedField,
  localizeCourse,
  localizeExamQuestion,
  localizeExamination,
  localizeModule,
  normalizeLanguageCode,
  setLocalizedFieldValue,
} from '../src/lib/localization.ts';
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
});
