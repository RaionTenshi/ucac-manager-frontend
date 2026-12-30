import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { retry, throwError, timer } from 'rxjs';
import { isTimeout } from '../services/to-api-failure';

const MAX_RETRIES = 2;
const FIRST_DELAY_MS = 500;
/** Le serveur redémarre ou est débordé : il peut répondre un instant plus tard. */
const TEMPORARY_STATUSES: readonly number[] = [0, 502, 503, 504];

/** Réessaie une lecture après une panne passagère. Jamais une écriture : elle pourrait se faire deux fois. */
export const readRetryInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.method !== 'GET') {
    return next(request);
  }
  return next(request).pipe(
    retry({
      count: MAX_RETRIES,
      delay: (error: unknown, attempt) =>
        isTemporary(error) ? timer(FIRST_DELAY_MS * 2 ** (attempt - 1)) : throwError(() => error),
    }),
  );
};

function isTemporary(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    TEMPORARY_STATUSES.includes(error.status) &&
    // Après un délai déjà long, recommencer ferait attendre trop longtemps.
    !isTimeout(error)
  );
}
