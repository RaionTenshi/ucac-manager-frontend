import { Routes } from '@angular/router';
import { permissionGuard } from './core/auth/permission.guard';
import { AdminRoles } from './features/admin-roles/admin-roles';
import { AdminUsers } from './features/admin-users/admin-users';
import { CctlStudent } from './features/cctl-student/cctl-student';
import { Forbidden } from './features/forbidden/forbidden';
import { Placeholder } from './features/placeholder/placeholder';
import { Parametres } from './features/parametres/parametres';
import { Presence } from './features/presence/presence';
import { Annees } from './features/annees/annees';
import { Progression } from './features/progression/progression';
import { Shell } from './shared/components/shell/shell';

const read = (module: string) => ({ module, action: 'read' as const });
const placeholder = (title: string, module: string) => ({
  component: Placeholder,
  data: { title, permission: read(module) },
});

export const routes: Routes = [
  { path: '403', component: Forbidden },
  {
    path: '',
    component: Shell,
    canActivateChild: [permissionGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'admin/users' },
      { path: 'dashboard', ...placeholder('Dashboard', 'dashboard') },
      {
        path: 'notes/cctl',
        component: CctlStudent,
        data: { title: 'Notes CCTL', permission: read('notes') },
      },
      { path: 'notes/general', ...placeholder('Notes générales', 'notes') },
      { path: 'notes/magistral', ...placeholder('Notes magistrales', 'notes') },
      { path: 'notes/project', ...placeholder('Notes de projet', 'notes') },
      { path: 'equipment', ...placeholder('Equipment', 'equipment') },
      {
        path: 'attendance',
        component: Presence,
        data: { title: 'Présence', permission: read('attendance') },
      },
      { path: 'documents', ...placeholder('Documents', 'documents') },
      {
        path: 'parametres',
        component: Parametres,
        data: { title: 'Paramètres' },
      },
      {
        path: 'progression',
        component: Progression,
        data: { title: 'Progression', permission: read('progression') },
      },
      {
        path: 'annees',
        component: Annees,
        data: { title: 'Années scolaires', permission: read('annees') },
      },
      { path: 'admin', pathMatch: 'full', redirectTo: 'admin/users' },
      {
        path: 'admin/users',
        component: AdminUsers,
        data: { title: 'Utilisateurs', permission: read('utilisateurs') },
      },
      {
        path: 'admin/roles',
        component: AdminRoles,
        data: { title: 'Rôles', permission: read('roles') },
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
