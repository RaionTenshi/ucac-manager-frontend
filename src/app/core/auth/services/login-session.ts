import { DOCUMENT, inject, Service, signal } from '@angular/core';
import { ActiveLanguage } from '@core/i18n/services/active-language';
import { internalUrl } from './internal-url';
import { KEYCLOAK_CLIENT } from './keycloak-client';

/** `unreachable` : Keycloak ne répond pas, on ne sait donc pas si l'utilisateur est connecté. */
export type LoginStatus = 'starting' | 'connected' | 'disconnected' | 'unreachable';

/** La session est finie : il faut se reconnecter. À ne pas confondre avec un réseau coupé. */
export class SessionExpiredError extends Error {
  override readonly name = 'SessionExpiredError';
}

/** Au-delà, l'app s'affiche sans attendre Keycloak. */
const START_TIMEOUT_MS = 6000;
/** Temps donné à chaque question posée à Keycloak dans une page invisible. */
const ANSWER_TIMEOUT_MS = 4000;
/** Le jeton est renouvelé s'il lui reste moins de temps que cela. */
const MIN_VALIDITY_SECONDS = 30;
/** Keycloak répond 400 quand il refuse de renouveler le jeton. */
const REFRESH_REFUSED = 400;

/**
 * La connexion avec Keycloak. Le mot de passe se tape chez Keycloak, jamais ici, et le jeton (la
 * preuve de connexion) reste en mémoire : il disparaît quand la page se ferme.
 */
@Service()
export class LoginSession {
  private readonly keycloak = inject(KEYCLOAK_CLIENT);
  private readonly activeLanguage = inject(ActiveLanguage);
  private readonly location = inject(DOCUMENT).location;

  private readonly currentStatus = signal<LoginStatus>('starting');
  readonly status = this.currentStatus.asReadonly();

  /** Retrouve une connexion déjà faite. À appeler une seule fois, au démarrage. N'échoue jamais. */
  async start(): Promise<void> {
    const restored = this.restore();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooLong = new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        // Si Keycloak répond plus tard, `restore` donnera quand même le bon état.
        this.currentStatus.set('unreachable');
        resolve();
      }, START_TIMEOUT_MS);
    });
    await Promise.race([restored, tooLong]);
    clearTimeout(timer);
  }

  /** Ouvre la page de connexion, puis revient à `returnPath` (la page ouverte, sinon). */
  async login(returnPath = this.currentPath()): Promise<void> {
    await this.keycloak.login({
      redirectUri: internalUrl(returnPath, this.location.origin),
      locale: this.activeLanguage.current(),
    });
  }

  /** Ferme la session chez Keycloak aussi. La page se recharge : la mémoire est donc vidée. */
  async logout(): Promise<void> {
    await this.keycloak.logout({ redirectUri: internalUrl('/', this.location.origin) });
  }

  /**
   * Un jeton encore valable. Si la session est finie, ouvre la page de connexion et échoue avec
   * `SessionExpiredError`. Toute autre erreur veut dire que Keycloak ne répond pas.
   */
  async freshToken(): Promise<string> {
    try {
      await this.keycloak.updateToken(MIN_VALIDITY_SECONDS);
    } catch (error) {
      if (!isRefreshRefused(error)) {
        throw error;
      }
      return this.expire();
    }
    return this.keycloak.token ?? this.expire();
  }

  /**
   * L'API refuse un jeton pourtant neuf. On ne rouvre pas la connexion tout seul : Keycloak
   * redonnerait le même jeton, et la page tournerait en rond.
   */
  forget(): void {
    this.currentStatus.set('disconnected');
  }

  private async restore(): Promise<void> {
    try {
      const connected = await this.keycloak.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        silentCheckSsoRedirectUri: `${this.location.origin}/silent-check-sso.html`,
        checkLoginIframe: false,
        messageReceiveTimeout: ANSWER_TIMEOUT_MS,
      });
      this.currentStatus.set(connected ? 'connected' : 'disconnected');
    } catch (error) {
      console.error('Keycloak ne répond pas.', error);
      this.currentStatus.set('unreachable');
    }
  }

  private async expire(): Promise<never> {
    this.currentStatus.set('disconnected');
    await this.login();
    throw new SessionExpiredError();
  }

  private currentPath(): string {
    return `${this.location.pathname}${this.location.search}${this.location.hash}`;
  }
}

function isRefreshRefused(error: unknown): boolean {
  return (
    error instanceof Error &&
    'response' in error &&
    error.response instanceof Response &&
    error.response.status === REFRESH_REFUSED
  );
}
