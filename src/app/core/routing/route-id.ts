import { CanMatchFn } from '@angular/router';

const ID = /^[1-9]\d{0,9}$/;

/** Un numéro lu dans l'adresse, ou `undefined` s'il manque ou n'en est pas un. */
export function toRouteId(value: unknown): number | undefined {
  return typeof value === 'string' && ID.test(value) ? Number(value) : undefined;
}

/** Une adresse comme `/sites/abc` donne la page introuvable, sans déranger le serveur. */
export const numericIdsGuard: CanMatchFn = (route, segments) =>
  (route.path ?? '')
    .split('/')
    .every(
      (part, index) => !part.startsWith(':') || toRouteId(segments[index]?.path) !== undefined,
    );
