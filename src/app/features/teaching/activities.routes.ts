import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards/access-guards';
import { PERMISSIONS } from '@core/auth/models/permission';
import { openPanelGuard } from '@core/forms/guards/open-panel-guard';
import { numericIdsGuard } from '@core/routing/route-id';

/** L'ordre compte : « types » et « new » passent avant le numéro d'une activité. */
export const activityRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'teaching.activities.title',
    canActivate: [permissionGuard(PERMISSIONS.viewTimetables)],
    loadComponent: () => import('./pages/activity-list/activity-list').then((m) => m.ActivityList),
  },
  {
    path: 'new',
    title: 'teaching.activities.new',
    canActivate: [permissionGuard(PERMISSIONS.planTeaching)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/new-activity/new-activity').then((m) => m.NewActivity),
  },
  {
    path: 'types',
    title: 'teaching.types.title',
    canActivate: [permissionGuard(PERMISSIONS.planTeaching, PERMISSIONS.deleteCourses)],
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/activity-types/activity-types').then((m) => m.ActivityTypes),
  },
  {
    // Sans droit demandé : un intervenant peut ouvrir l'activité qu'il anime. Le serveur décide.
    path: ':activityId',
    title: 'teaching.activities.one',
    canMatch: [numericIdsGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/activity-detail/activity-detail').then((m) => m.ActivityDetail),
  },
];
