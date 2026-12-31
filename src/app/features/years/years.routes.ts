import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards/access-guards';
import { PERMISSIONS, YEAR_PERMISSIONS } from '@core/auth/models/permission';
import { openPanelGuard } from '@core/forms/guards/open-panel-guard';
import { numericIdsGuard } from '@core/routing/route-id';

const { viewProgressions, switchYears, prepareYears } = PERMISSIONS;

const yearResults = () => import('./pages/year-results/year-results').then((m) => m.YearResults);

/** `title` contient la clé d'un texte. Un nom d'étudiant n'y va jamais. */
export const yearRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'years.list.title',
    canActivate: [permissionGuard(...YEAR_PERMISSIONS)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/year-list/year-list').then((m) => m.YearList),
  },
  {
    // Sans numéro : l'année ouverte. C'est l'adresse du menu.
    path: 'results',
    title: 'years.results.title',
    canActivate: [permissionGuard(viewProgressions)],
    canDeactivate: [openPanelGuard],
    loadComponent: yearResults,
  },
  {
    path: ':yearId/results',
    title: 'years.results.title',
    canMatch: [numericIdsGuard],
    canActivate: [permissionGuard(viewProgressions)],
    canDeactivate: [openPanelGuard],
    loadComponent: yearResults,
  },
  {
    path: ':yearId/close',
    title: 'years.closing.title',
    canMatch: [numericIdsGuard],
    canActivate: [permissionGuard(switchYears)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/year-closing/year-closing').then((m) => m.YearClosing),
  },
  {
    path: ':yearId/prepare',
    title: 'years.start.title',
    canMatch: [numericIdsGuard],
    canActivate: [permissionGuard(prepareYears, switchYears)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/year-start/year-start').then((m) => m.YearStart),
  },
  {
    // Sans droit demandé : un étudiant ouvre son parcours, un parent celui de ses enfants, et le
    // serveur refuse les autres.
    path: 'students/:personId',
    title: 'years.path.title',
    canMatch: [numericIdsGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/student-progress/student-progress').then((m) => m.StudentProgress),
  },
];
