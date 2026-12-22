import { de } from './translations/de';
import { en } from './translations/en';
import { es } from './translations/es';
import { fr } from './translations/fr';
import { it } from './translations/it';
import { nl } from './translations/nl';
import type { TranslationStrings } from './translations/types';

export type { TranslationStrings } from './translations/types';

export const TRANSLATIONS = { fr, en, es, de, it, nl } satisfies Record<string, TranslationStrings>;

export const SUPPORTED_TRANSLATION_LANGUAGES = ['fr', 'en', 'es', 'de', 'it', 'nl'] as const;

export function getTranslation(lang: string = 'en'): TranslationStrings {
  const code = lang.trim().toLowerCase().split(/[-_]/)[0];
  return TRANSLATIONS[code as keyof typeof TRANSLATIONS] ?? TRANSLATIONS.en;
}
