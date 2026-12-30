/** Les langues de l'app. Ajouter une langue commence ici. */
export const LANGUAGES = ['fr', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

/** Utilisée quand le navigateur ne demande ni le français ni l'anglais. */
export const DEFAULT_LANGUAGE: Language = 'fr';

/** Chaque langue s'écrit dans sa propre langue : ces noms ne se traduisent donc pas. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  fr: 'Français',
  en: 'English',
};

/** Règles d'écriture des dates et des nombres. Anglais britannique : le jour avant le mois. */
const LANGUAGE_LOCALES: Readonly<Record<Language, string>> = {
  fr: 'fr-FR',
  en: 'en-GB',
};

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/** Pour `Intl`, l'outil du navigateur qui écrit les dates et les nombres. */
export function localeOf(language: string): string {
  return LANGUAGE_LOCALES[isLanguage(language) ? language : DEFAULT_LANGUAGE];
}
