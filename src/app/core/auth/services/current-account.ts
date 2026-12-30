import { HttpClient, httpResource } from '@angular/common/http';
import { computed, effect, inject, Service, untracked } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toApiFailure } from '@core/http/services/to-api-failure';
import { ActiveLanguage } from '@core/i18n/services/active-language';
import { Language } from '@shared/models/language';
import { toCurrentUser } from '../mappers/current-user-mapper';
import { AccessTarget } from '../models/grant';
import { covers } from './covers';
import { LoginSession } from './login-session';

/**
 * - `anonymous` : personne n'est connecté ;
 * - `loading` : on cherche qui est connecté ;
 * - `ready` : l'utilisateur et ses droits sont connus ;
 * - `disabled` : la connexion marche, mais le compte n'est pas actif dans l'app ;
 * - `failed` : le compte n'a pas pu être lu ;
 * - `unreachable` : Keycloak ne répond pas.
 */
export type AccountStatus =
  'anonymous' | 'loading' | 'ready' | 'disabled' | 'failed' | 'unreachable';

/** Qui est connecté, et ce qu'il a le droit de faire. Tout vient de l'API, jamais du jeton. */
@Service()
export class CurrentAccount {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly session = inject(LoginSession);
  private readonly activeLanguage = inject(ActiveLanguage);

  private readonly me = httpResource(
    () => (this.session.status() === 'connected' ? `${this.baseUrl}/me` : undefined),
    { parse: toCurrentUser },
  );

  readonly user = computed(() => (this.me.hasValue() ? this.me.value() : null));
  readonly failure = computed(() => {
    const error = this.me.error();
    return error ? toApiFailure(error) : null;
  });
  readonly status = computed<AccountStatus>(() => {
    switch (this.session.status()) {
      case 'starting':
        return 'loading';
      case 'disconnected':
        return 'anonymous';
      case 'unreachable':
        return 'unreachable';
      case 'connected':
        return this.connectedStatus();
    }
  });

  constructor() {
    const accountId = computed(() => this.user()?.accountId);
    // À la connexion, l'app prend la langue du compte. Une seule fois : ensuite, l'utilisateur choisit.
    effect(() => {
      if (accountId() !== undefined) {
        untracked(() => void this.useAccountLanguage());
      }
    });
  }

  /** Sans élément, dit si le droit existe, quelle que soit sa portée : pour montrer un menu. */
  has(permission: string): boolean {
    return this.grantsOf(permission).length > 0;
  }

  /** Dit si le droit va jusqu'à cet élément. Avec `{}`, il faut toute l'école. */
  can(permission: string, target: AccessTarget): boolean {
    return this.grantsOf(permission).some((grant) => covers(grant, target));
  }

  reload(): void {
    this.me.reload();
  }

  /** Garde la langue dans le compte : elle servira aussi pour les notifications. */
  saveLanguage(language: Language): Observable<void> {
    return this.http.put(`${this.baseUrl}/me/language`, { language }).pipe(map(() => undefined));
  }

  private connectedStatus(): AccountStatus {
    if (this.me.error()) {
      return this.failure()?.code === 'ACCOUNT_DISABLED' ? 'disabled' : 'failed';
    }
    return this.user() ? 'ready' : 'loading';
  }

  private grantsOf(permission: string) {
    return this.user()?.grants.filter((grant) => grant.permission === permission) ?? [];
  }

  private async useAccountLanguage(): Promise<void> {
    const language = this.user()?.language;
    if (!language || language === this.activeLanguage.current()) {
      return;
    }
    try {
      await this.activeLanguage.change(language);
    } catch (error) {
      console.error("La langue du compte n'a pas pu être affichée.", error);
    }
  }
}
