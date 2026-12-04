export type PermissionAction = 'create' | 'read' | 'update' | 'delete';

export interface Permission {
  module: string;
  action: PermissionAction;
}

export function permissionKey(permission: Permission) {
  return `${permission.module}:${permission.action}`;
}
