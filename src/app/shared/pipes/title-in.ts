export interface BilingualTitle {
  readonly title: string;
  readonly titleEn: string | null;
}

/** Le titre dans la langue affichée. Sans titre anglais, le titre français reste. */
export function titleIn({ title, titleEn }: BilingualTitle, language: string): string {
  return language === 'en' ? (titleEn ?? title) : title;
}
