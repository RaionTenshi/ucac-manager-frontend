import { HttpInterceptorFn } from '@angular/common/http';

/** Assez long pour un réseau lent, assez court pour ne pas laisser l'utilisateur sans réponse. */
export const REQUEST_TIMEOUT_MS = 30_000;

/** Aucun appel n'attend sans fin. Un appel plus long, comme un import, donne son propre délai. */
export const requestTimeoutInterceptor: HttpInterceptorFn = (request, next) =>
  next(request.timeout === undefined ? request.clone({ timeout: REQUEST_TIMEOUT_MS }) : request);
