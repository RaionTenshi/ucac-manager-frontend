import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { provideTransloco } from '@jsverse/transloco';
import { authInterceptor } from '@core/auth/interceptors/auth-interceptor';
import { LoginSession } from '@core/auth/services/login-session';
import { API_BASE_URL } from '@core/config/api-base-url';
import { KEYCLOAK_SETTINGS } from '@core/config/keycloak-settings';
import { acceptLanguageInterceptor } from '@core/http/interceptors/accept-language-interceptor';
import { readRetryInterceptor } from '@core/http/interceptors/read-retry-interceptor';
import { requestTimeoutInterceptor } from '@core/http/interceptors/request-timeout-interceptor';
import { ActiveLanguage } from '@core/i18n/services/active-language';
import { TranslatedTitle } from '@core/i18n/services/translated-title';
import { TranslationLoader } from '@core/i18n/services/translation-loader';
import { DEFAULT_LANGUAGE, LANGUAGES } from '@shared/models/language';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      // Les parties de l'adresse (:siteId, ?year=) arrivent dans les input() de la page.
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      // Quand une page refuse de se fermer, l'historique du navigateur reste juste.
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),
    { provide: TitleStrategy, useClass: TranslatedTitle },
    // Absent pendant le développement : il garderait de vieux fichiers.
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() }),
    provideHttpClient(
      withInterceptors([
        acceptLanguageInterceptor,
        requestTimeoutInterceptor,
        // Avant le jeton : chaque nouvel essai en demande un valable.
        readRetryInterceptor,
        authInterceptor,
      ]),
    ),
    // Adresses de ton ordinateur. Celles du serveur de l'école ne sont pas encore connues (O13).
    { provide: API_BASE_URL, useValue: 'http://localhost:8080/api/v1' },
    {
      provide: KEYCLOAK_SETTINGS,
      useValue: { url: 'http://localhost:8181', realm: 'ucac', clientId: 'ucac-web' },
    },
    provideTransloco({
      config: {
        availableLangs: [...LANGUAGES],
        defaultLang: DEFAULT_LANGUAGE,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslationLoader,
    }),
    provideAppInitializer(() => inject(ActiveLanguage).start()),
    provideAppInitializer(() => inject(LoginSession).start()),
  ],
};
