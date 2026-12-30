import { computed, DOCUMENT, inject, Service } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, timeout } from 'rxjs';
import { DEFAULT_LANGUAGE, isLanguage, Language } from '@shared/models/language';

/** Au-delà, l'app démarre sans attendre les textes : elle ne doit jamais rester bloquée. */
const START_TIMEOUT_MS = 5000;

/** La langue affichée : la choisir au démarrage, la changer, la faire connaître au reste de l'app. */
@Service()
export class ActiveLanguage {
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);

  private lastRequested: Language | null = null;

  readonly current = computed<Language>(() => {
    const language = this.transloco.activeLang();
    return isLanguage(language) ? language : DEFAULT_LANGUAGE;
  });

  /** À appeler une seule fois, avant le premier affichage. N'échoue jamais. */
  async start(): Promise<void> {
    const language = this.browserLanguage();
    this.lastRequested = language;
    try {
      await firstValueFrom(this.transloco.load(language).pipe(timeout(START_TIMEOUT_MS)));
    } catch (error) {
      console.error('Les textes de la langue de départ ne sont pas chargés.', error);
    }
    this.apply(language);
  }

  /** Échoue si les textes ne se chargent pas : la langue affichée ne change alors pas. */
  async change(language: Language): Promise<void> {
    this.lastRequested = language;
    await firstValueFrom(this.transloco.load(language));
    // L'utilisateur a pu choisir une autre langue pendant le chargement : la dernière gagne.
    if (this.lastRequested === language) {
      this.apply(language);
    }
  }

  private apply(language: Language): void {
    this.transloco.setActiveLang(language);
    this.document.documentElement.lang = language;
  }

  /** La première langue du navigateur que l'app connaît : « en-US » donne « en ». */
  private browserLanguage(): Language {
    const preferred = this.document.defaultView?.navigator.languages ?? [];
    return preferred.map((tag) => tag.split('-')[0]).find(isLanguage) ?? DEFAULT_LANGUAGE;
  }
}
