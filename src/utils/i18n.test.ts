import { describe, expect, it } from 'vitest';
import {
  getTranslation,
  SUPPORTED_TRANSLATION_LANGUAGES,
  TRANSLATIONS,
} from './i18n';

const referenceKeys = Object.keys(TRANSLATIONS.en).sort();

describe('TRANSLATIONS', () => {
  it('ships every supported language', () => {
    expect(Object.keys(TRANSLATIONS).sort()).toEqual(
      [...SUPPORTED_TRANSLATION_LANGUAGES].sort(),
    );
  });

  it.each(SUPPORTED_TRANSLATION_LANGUAGES)(
    'defines the same keys as English for "%s"',
    (language) => {
      expect(Object.keys(TRANSLATIONS[language]).sort()).toEqual(referenceKeys);
    },
  );

  it.each(SUPPORTED_TRANSLATION_LANGUAGES)(
    'does not contain empty strings for "%s"',
    (language) => {
      const emptyKeys = Object.entries(TRANSLATIONS[language])
        .filter(([key]) => key !== 'days' && key !== 'months')
        .filter(([, value]) => typeof value === 'string' && value.trim() === '')
        .map(([key]) => key);

      expect(emptyKeys).toEqual([]);
    },
  );

  it.each(SUPPORTED_TRANSLATION_LANGUAGES)(
    'defines seven day names and twelve month names for "%s"',
    (language) => {
      expect(TRANSLATIONS[language].days).toHaveLength(7);
      expect(TRANSLATIONS[language].months).toHaveLength(12);
    },
  );
});

describe('getTranslation', () => {
  it('returns the matching language', () => {
    expect(getTranslation('fr')).toBe(TRANSLATIONS.fr);
  });

  it('accepts regional and uppercase language codes', () => {
    expect(getTranslation('fr-CA')).toBe(TRANSLATIONS.fr);
    expect(getTranslation('DE_at')).toBe(TRANSLATIONS.de);
  });

  it('falls back to English for unknown languages', () => {
    expect(getTranslation('xx')).toBe(TRANSLATIONS.en);
    expect(getTranslation('')).toBe(TRANSLATIONS.en);
  });
});
