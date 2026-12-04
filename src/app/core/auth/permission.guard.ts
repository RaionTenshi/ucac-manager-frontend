import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { Auth } from './auth';
import { Permission } from './permission';

export const permissionGuard: CanActivateChildFn = (route) => {
  const permission = route.data['permission'] as Permission | undefined;

  if (!permission) return true;

  const auth = inject(Auth);
  const allowed = auth.can(permission.module, permission.action);

  return allowed ? true : inject(Router).createUrlTree(['/403']);
};
