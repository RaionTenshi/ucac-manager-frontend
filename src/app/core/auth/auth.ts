import { Injectable, signal } from '@angular/core';
import { PermissionAction } from './permission';

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  permissions: string[];
}

const MOCK_USER: CurrentUser = {
  id: 1,
  name: 'Utilisateur Démo',
  email: 'demo@ucac-icam.local',
  permissions: ['*:*'],
};

@Injectable({ providedIn: 'root' })
export class Auth {
  readonly user = signal<CurrentUser | null>(MOCK_USER);

  can(module: string, action: PermissionAction = 'read') {
    const permissions = this.user()?.permissions ?? [];

    return (
      permissions.includes('*:*') ||
      permissions.includes(`${module}:*`) ||
      permissions.includes(`${module}:${action}`)
    );
  }
}
