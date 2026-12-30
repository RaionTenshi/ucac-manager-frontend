import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { LoginSession } from '@core/auth/services/login-session';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { MessagePage } from '@shared/ui/templates/message-page/message-page';

@Component({
  selector: 'app-account-disabled',
  imports: [Button, Icon, MessagePage, TranslocoPipe],
  templateUrl: './account-disabled.html',
})
export class AccountDisabled {
  private readonly session = inject(LoginSession);

  protected readonly failure = inject(CurrentAccount).failure;

  protected logout(): void {
    this.session.logout().catch((error: unknown) => {
      console.error("La déconnexion n'a pas pu s'ouvrir.", error);
    });
  }
}
