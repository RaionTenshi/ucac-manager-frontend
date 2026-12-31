import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards/access-guards';
import { PERMISSIONS } from '@core/auth/models/permission';
import { openPanelGuard } from '@core/forms/guards/open-panel-guard';
import { numericIdsGuard } from '@core/routing/route-id';

const { createRoles, updateRoles, assignRoles } = PERMISSIONS;
const readGuard = permissionGuard(createRoles, updateRoles, assignRoles);

/** Sous `/roles`. */
export const roleRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'accounts.roles.title',
    canActivate: [readGuard],
    loadComponent: () => import('./pages/role-list/role-list').then((m) => m.RoleList),
  },
  {
    path: 'new',
    title: 'accounts.roles.new',
    canActivate: [permissionGuard(createRoles)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/role-rights/role-rights').then((m) => m.RoleRights),
  },
  {
    path: ':roleId',
    title: 'accounts.role.title',
    canMatch: [numericIdsGuard],
    canActivate: [readGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/role-detail/role-detail').then((m) => m.RoleDetail),
  },
  {
    path: ':roleId/permissions',
    title: 'accounts.role.editRights',
    canMatch: [numericIdsGuard],
    canActivate: [permissionGuard(updateRoles)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/role-rights/role-rights').then((m) => m.RoleRights),
  },
];
