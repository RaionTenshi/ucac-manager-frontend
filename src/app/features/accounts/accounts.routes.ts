import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards/access-guards';
import { PERMISSIONS } from '@core/auth/models/permission';
import { openPanelGuard } from '@core/forms/guards/open-panel-guard';
import { numericIdsGuard } from '@core/routing/route-id';

const { inviteUsers, viewAccounts, assignRoles } = PERMISSIONS;
const accountGuard = permissionGuard(inviteUsers, viewAccounts, assignRoles);

/** Sous `/accounts`. Un nom de personne ne va jamais dans un titre : le navigateur le garderait. */
export const accountRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'accounts.list.title',
    canActivate: [accountGuard],
    loadComponent: () => import('./pages/account-list/account-list').then((m) => m.AccountList),
  },
  {
    path: 'invite',
    title: 'accounts.invite.title',
    canActivate: [permissionGuard(inviteUsers)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/invite/invite').then((m) => m.Invite),
  },
  {
    path: ':accountId',
    title: 'accounts.detail.title',
    canMatch: [numericIdsGuard],
    canActivate: [accountGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/account-detail/account-detail').then((m) => m.AccountDetail),
  },
];
