import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';

const APP_NAME = 'UCAC-ICAM';

/** Traduit le titre de l'onglet. Dans une route, `title` contient la clé du texte, pas le texte. */
@Injectable()
export class TranslatedTitle extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly transloco = inject(TranslocoService);
  private readonly key = signal<string | undefined>(undefined);

  constructor() {
    super();
    effect(() => {
      const key = this.key();
      const language = this.transloco.activeLang();
      this.title.setTitle(
        key ? `${this.transloco.translate(key, {}, language)} - ${APP_NAME}` : APP_NAME,
      );
    });
  }

  override updateTitle(state: RouterStateSnapshot): void {
    this.key.set(this.buildTitle(state));
  }
}
