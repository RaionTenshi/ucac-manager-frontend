import { Routes } from '@angular/router';
import { openPanelGuard } from '@core/forms/guards/open-panel-guard';
import { numericIdsGuard } from '@core/routing/route-id';

const classProgramme = () =>
  import('./pages/class-programme/class-programme').then((m) => m.ClassProgramme);

/**
 * Sans droit demandé : un étudiant lit le programme de sa classe, un parent celui de ses enfants, et
 * le serveur refuse les autres.
 */
export const programmeRoutes: Routes = [
  {
    // Sans numéro : la première classe de l'année ouverte. C'est l'adresse du menu.
    path: '',
    pathMatch: 'full',
    title: 'teaching.programme.title',
    canDeactivate: [openPanelGuard],
    loadComponent: classProgramme,
  },
  {
    path: ':placementId/groups',
    title: 'groups.title',
    canMatch: [numericIdsGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/class-groups/class-groups').then((m) => m.ClassGroups),
  },
  {
    path: ':placementId',
    title: 'teaching.programme.title',
    canMatch: [numericIdsGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: classProgramme,
  },
];
