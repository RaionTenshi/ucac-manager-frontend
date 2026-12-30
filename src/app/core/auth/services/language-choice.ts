import { inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ActiveLanguage } from '@core/i18n/services/active-language';
import { Language } from '@shared/models/language';
import { CurrentAccount } from './current-account';

export type LanguageProblem = 'language.changeFailed' | 'language.saveFailed';

/** Changer la langue à l'écran, puis la garder dans le compte si quelqu'un est connecté. */
@Service()
export class LanguageChoice {
  private readonly activeLanguage = inject(ActiveLanguage);
  private readonly account = inject(CurrentAccount);

  private readonly currentProblem = signal<LanguageProblem | null>(null);
  /** Le texte à traduire quand quelque chose a échoué. */
  readonly problem = this.currentProblem.asReadonly();
  readonly current = this.activeLanguage.current;

  async choose(language: Language): Promise<void> {
    this.currentProblem.set(null);
    try {
      await this.activeLanguage.change(language);
    } catch {
      this.currentProblem.set('language.changeFailed');
      return;
    }
    if (this.account.status() !== 'ready') {
      return;
    }
    try {
      await firstValueFrom(this.account.saveLanguage(language));
    } catch {
      this.currentProblem.set('language.saveFailed');
    }
  }
}
