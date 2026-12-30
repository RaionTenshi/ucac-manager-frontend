import { Component, computed, DOCUMENT, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { AppUpdate } from '@core/pwa/services/app-update';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { Button } from '@shared/ui/atoms/button/button';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { NoticeBanner } from '@shared/ui/organisms/notice-banner/notice-banner';

/** La racine : les bandeaux de toute l'app, puis la page, ou un message si le compte est inconnu. */
@Component({
  imports: [Button, ErrorState, NoticeBanner, RouterOutlet, TranslocoPipe],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  private readonly account = inject(CurrentAccount);
  private readonly update = inject(AppUpdate);
  private readonly router = inject(Router);
  private readonly location = inject(DOCUMENT).location;

  protected readonly online = inject(NetworkStatus).online;
  protected readonly accountStatus = this.account.status;
  protected readonly updateState = this.update.state;
  /** Le message du serveur est montré tel quel. Sinon, la clé d'un de nos textes. */
  protected readonly problem = computed(() => {
    if (!this.online()) {
      return { message: null, key: 'offline.start' };
    }
    const failure = this.account.failure();
    return failure
      ? { message: failure.message, key: failure.fallbackKey }
      : { message: null, key: 'account.unreachable' };
  });

  constructor() {
    let wasReady = false;
    effect(() => {
      const status = this.account.status();
      if (status === 'anonymous' && wasReady) {
        // La session s'est arrêtée pendant l'utilisation : les pages privées se ferment.
        void this.router.navigate(['/welcome'], { queryParams: { returnUrl: this.router.url } });
      }
      wasReady = status === 'ready';
    });
  }

  protected retry(): void {
    if (this.accountStatus() === 'failed') {
      this.account.reload();
    } else {
      // Keycloak ne se relance qu'avec la page.
      this.location.reload();
    }
  }

  protected useNewVersion(): void {
    this.update.reload();
  }
}
