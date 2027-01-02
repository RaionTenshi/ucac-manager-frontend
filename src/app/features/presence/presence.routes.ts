import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards/access-guards';
import { PERMISSIONS } from '@core/auth/models/permission';
import { numericIdsGuard } from '@core/routing/route-id';

const studentPresence = () =>
  import('./pages/student-presence/student-presence').then((m) => m.StudentPresence);

/** `title` contient la clé d'un texte. Un nom d'étudiant n'y va jamais. */
export const presenceRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'presence.classes.title',
    canActivate: [permissionGuard(PERMISSIONS.viewPresence)],
    loadComponent: () =>
      import('./pages/presence-overview/presence-overview').then((m) => m.PresenceOverview),
  },
  {
    path: 'classes/:placementId',
    title: 'presence.classes.one',
    canMatch: [numericIdsGuard],
    canActivate: [permissionGuard(PERMISSIONS.viewPresence)],
    loadComponent: () =>
      import('./pages/class-presence/class-presence').then((m) => m.ClassPresence),
  },
  { path: 'me', title: 'presence.report.ownTitle', loadComponent: studentPresence },
  {
    // Sans droit demandé : un parent ouvre celle de ses enfants, et le serveur refuse les autres.
    path: 'students/:personId',
    title: 'presence.report.title',
    canMatch: [numericIdsGuard],
    loadComponent: studentPresence,
  },
];
