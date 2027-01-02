import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards/access-guards';
import { PERMISSIONS } from '@core/auth/models/permission';

export const hoursRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'presence.hours.staff',
    canActivate: [permissionGuard(PERMISSIONS.viewHours)],
    loadComponent: () => import('./pages/staff-hours/staff-hours').then((m) => m.StaffHours),
  },
  {
    // Chaque intervenant lit les siennes, sans droit particulier.
    path: 'me',
    title: 'presence.hours.own',
    loadComponent: () => import('./pages/own-hours/own-hours').then((m) => m.OwnHours),
  },
];
