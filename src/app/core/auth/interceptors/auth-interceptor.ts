import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { LoginSession, SessionExpiredError } from '../services/login-session';

const UNAUTHORIZED = 401;
const NO_ANSWER = 0;

/** Ajoute la preuve de connexion aux appels à notre API, et à eux seuls. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(LoginSession);
  if (!request.url.startsWith(`${inject(API_BASE_URL)}/`) || session.status() !== 'connected') {
    return next(request);
  }
  return from(session.freshToken()).pipe(
    // Donne à cet échec la forme d'une erreur d'appel : le reste de l'app n'en connaît qu'une.
    catchError((error: unknown) =>
      throwError(
        () =>
          new HttpErrorResponse({
            error,
            status: error instanceof SessionExpiredError ? UNAUTHORIZED : NO_ANSWER,
            url: request.url,
          }),
      ),
    ),
    switchMap((token) =>
      next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === UNAUTHORIZED) {
            session.forget();
          }
          return throwError(() => error);
        }),
      ),
    ),
  );
};
