import { Routes } from '@angular/router';
import {
  activeAccountGuard,
  anonymousGuard,
  disabledAccountGuard,
  permissionGuard,
} from '@core/auth/guards/access-guards';
import { PERMISSIONS } from '@core/auth/models/permission';

/** `title` contient la clé d'un texte : `TranslatedTitle` le traduit. */
export const routes: Routes = [
  {
    path: 'welcome',
    title: 'welcome.pageTitle',
    canActivate: [anonymousGuard],
    loadComponent: () => import('@features/access/pages/welcome/welcome').then((m) => m.Welcome),
  },
  {
    path: 'account-disabled',
    title: 'accountDisabled.title',
    canActivate: [disabledAccountGuard],
    loadComponent: () =>
      import('@features/access/pages/account-disabled/account-disabled').then(
        (m) => m.AccountDisabled,
      ),
  },
  {
    path: '',
    canActivate: [activeAccountGuard],
    loadComponent: () => import('./shell/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'navigation.home',
        loadComponent: () => import('@features/home/pages/home/home').then((m) => m.Home),
      },
      {
        path: 'structure',
        canActivate: [permissionGuard(PERMISSIONS.viewStructure)],
        loadChildren: () =>
          import('@features/structure/structure.routes').then((m) => m.structureRoutes),
      },
      {
        // Pas de droit ici : chaque page du module dit le sien.
        path: 'people',
        loadChildren: () => import('@features/people/people.routes').then((m) => m.peopleRoutes),
      },
      {
        path: 'years',
        loadChildren: () => import('@features/years/years.routes').then((m) => m.yearRoutes),
      },
      {
        path: 'accounts',
        loadChildren: () =>
          import('@features/accounts/accounts.routes').then((m) => m.accountRoutes),
      },
      {
        path: 'roles',
        loadChildren: () => import('@features/accounts/roles.routes').then((m) => m.roleRoutes),
      },
      {
        path: 'forbidden',
        title: 'forbidden.title',
        loadComponent: () =>
          import('@features/access/pages/forbidden/forbidden').then((m) => m.Forbidden),
      },
      {
        path: '**',
        title: 'notFound.title',
        loadComponent: () =>
          import('@features/access/pages/not-found/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
