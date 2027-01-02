import { Routes } from '@angular/router';
import {
  activeAccountGuard,
  anonymousGuard,
  disabledAccountGuard,
  permissionGuard,
} from '@core/auth/guards/access-guards';
import { PERMISSIONS } from '@core/auth/models/permission';
import { openPanelGuard } from '@core/forms/guards/open-panel-guard';
import { numericIdsGuard } from '@core/routing/route-id';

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
        path: 'programme',
        loadChildren: () =>
          import('@features/teaching/programme.routes').then((m) => m.programmeRoutes),
      },
      {
        path: 'catalogue',
        title: 'teaching.catalogue.title',
        canActivate: [permissionGuard(PERMISSIONS.viewCourses)],
        canDeactivate: [openPanelGuard],
        loadComponent: () =>
          import('@features/teaching/pages/catalogue/catalogue').then((m) => m.Catalogue),
      },
      {
        path: 'activities',
        loadChildren: () =>
          import('@features/teaching/activities.routes').then((m) => m.activityRoutes),
      },
      {
        path: 'timetable',
        loadChildren: () =>
          import('@features/teaching/timetable.routes').then((m) => m.timetableRoutes),
      },
      {
        // Sans droit demandé : un étudiant ouvre sa propre séance. Le serveur refuse les autres.
        path: 'sessions/:sessionId',
        title: 'sessions.one',
        canMatch: [numericIdsGuard],
        canDeactivate: [openPanelGuard],
        loadComponent: () =>
          import('@features/teaching/pages/session-detail/session-detail').then(
            (m) => m.SessionDetail,
          ),
      },
      {
        // Sans droit demandé : un intervenant n'en a pas besoin (ACC-10). Le serveur refuse les autres.
        path: 'sessions/:sessionId/presence',
        title: 'presence.sheet.title',
        canMatch: [numericIdsGuard],
        canDeactivate: [openPanelGuard],
        loadComponent: () =>
          import('@features/presence/pages/session-presence/session-presence').then(
            (m) => m.SessionPresence,
          ),
      },
      {
        path: 'presence',
        loadChildren: () =>
          import('@features/presence/presence.routes').then((m) => m.presenceRoutes),
      },
      {
        path: 'hours',
        loadChildren: () => import('@features/presence/hours.routes').then((m) => m.hoursRoutes),
      },
      {
        path: 'sign',
        title: 'presence.sign.title',
        loadComponent: () => import('@features/presence/pages/sign/sign').then((m) => m.Sign),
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
