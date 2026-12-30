import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { filter, map, Observable, take } from 'rxjs';
import { Permission } from '../models/permission';
import { AccountStatus, CurrentAccount } from '../services/current-account';

/*
 * Ces gardes évitent d'ouvrir une page inutile. Elles ne protègent rien : le serveur vérifie tout.
 */

/** Attend de savoir qui est là. Pendant ce temps, ou en cas de panne, `App` montre un message. */
function knownStatus(): Observable<AccountStatus> {
  return toObservable(inject(CurrentAccount).status).pipe(
    filter((status) => status === 'ready' || status === 'anonymous' || status === 'disabled'),
    take(1),
  );
}

/** Pour les pages réservées à un compte actif. */
export const activeAccountGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return knownStatus().pipe(
    map((status): boolean | UrlTree => {
      switch (status) {
        case 'ready':
          return true;
        case 'disabled':
          return router.createUrlTree(['/account-disabled']);
        default:
          return router.createUrlTree(['/welcome'], { queryParams: { returnUrl: state.url } });
      }
    }),
  );
};

/** Pour la page de bienvenue : quelqu'un de déjà connecté va à l'accueil. */
export const anonymousGuard: CanActivateFn = () => {
  const router = inject(Router);
  return knownStatus().pipe(
    map((status) => (status === 'anonymous' ? true : router.createUrlTree(['/']))),
  );
};

/** Pour la page « compte non actif » : elle n'a de sens que dans ce cas. */
export const disabledAccountGuard: CanActivateFn = () => {
  const router = inject(Router);
  return knownStatus().pipe(
    map((status) => (status === 'disabled' ? true : router.createUrlTree(['/']))),
  );
};

/** À poser sous `activeAccountGuard` : les droits sont alors connus. Un seul de ces droits suffit. */
export function permissionGuard(...permissions: readonly Permission[]): CanActivateFn {
  return () => {
    const account = inject(CurrentAccount);
    return (
      permissions.some((permission) => account.has(permission)) ||
      inject(Router).createUrlTree(['/forbidden'])
    );
  };
}
