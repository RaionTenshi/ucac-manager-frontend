import { Component, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageChoice } from '@core/auth/services/language-choice';
import { LoginSession } from '@core/auth/services/login-session';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { Language, LANGUAGE_NAMES, LANGUAGES } from '@shared/models/language';
import { Button } from '@shared/ui/atoms/button/button';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { MessagePage } from '@shared/ui/templates/message-page/message-page';

@Component({
  selector: 'app-welcome',
  imports: [Button, ChoiceSwitch, MessagePage, TranslocoPipe],
  templateUrl: './welcome.html',
})
export class Welcome {
  private readonly session = inject(LoginSession);
  private readonly languageChoice = inject(LanguageChoice);

  /** La page demandée avant la connexion, lue dans l'adresse. `LoginSession` vérifie qu'elle est à nous. */
  readonly returnUrl = input<string>();

  protected readonly online = inject(NetworkStatus).online;
  protected readonly language = this.languageChoice.current;
  protected readonly languageProblem = this.languageChoice.problem;
  protected readonly languages = LANGUAGES.map((language) => ({
    value: language,
    label: LANGUAGE_NAMES[language],
    lang: language,
  }));
  protected readonly leaving = signal(false);
  protected readonly failed = signal(false);

  protected chooseLanguage(language: Language): void {
    void this.languageChoice.choose(language);
  }

  /** Le navigateur part chez Keycloak : le bouton reste bloqué jusque-là. */
  protected async login(): Promise<void> {
    this.leaving.set(true);
    this.failed.set(false);
    try {
      await this.session.login(this.returnUrl() ?? '/');
    } catch (error) {
      console.error("La page de connexion n'a pas pu s'ouvrir.", error);
      this.leaving.set(false);
      this.failed.set(true);
    }
  }
}
