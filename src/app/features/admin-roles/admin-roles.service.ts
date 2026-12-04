import { Injectable, computed, signal } from '@angular/core';
import { PermissionAction } from '../../core/auth/permission';
import { ACTION_OPTIONS, MOCK_ROLES, MODULE_OPTIONS } from './admin-roles.data';
import { Role } from './admin-roles.model';

@Injectable({ providedIn: 'root' })
export class AdminRolesService {
  readonly roles = signal<Role[]>(
    MOCK_ROLES.map((role) => ({ ...role, permissions: [...role.permissions] })),
  );

  readonly manualRoles = computed(() =>
    this.roles().filter((role) => role.modeAttribution === 'manuel'),
  );

  private nextId = Math.max(...MOCK_ROLES.map((role) => role.id)) + 1;

  permissionKeys(): string[] {
    return MODULE_OPTIONS.flatMap((module) =>
      ACTION_OPTIONS.map((action) => `${module.id}:${action.id}`),
    );
  }

  isValidPermission(key: string): boolean {
    const [module, action] = key.split(':');
    return (
      MODULE_OPTIONS.some((item) => item.id === module) &&
      ACTION_OPTIONS.some((item) => item.id === (action as PermissionAction))
    );
  }

  codeFromLibelle(libelle: string): string {
    return libelle
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toUpperCase();
  }

  createRole(code: string, libelle: string, description: string): Role | undefined {
    const normalizedCode = this.normalizeCode(code);
    const trimmedLibelle = libelle.trim();
    if (!normalizedCode || !trimmedLibelle) return undefined;
    if (this.roles().some((role) => role.code === normalizedCode)) return undefined;
    if (this.roles().some((role) => role.libelle.toLowerCase() === trimmedLibelle.toLowerCase())) {
      return undefined;
    }

    const role: Role = {
      id: this.nextId++,
      code: normalizedCode,
      libelle: trimmedLibelle,
      modeAttribution: 'manuel',
      systeme: false,
      description: description.trim(),
      permissions: [],
    };
    this.roles.update((roles) => [...roles, role]);
    return role;
  }

  normalizeCode(code: string): string {
    return this.codeFromLibelle(code);
  }

  setPermissions(roleId: number, keys: string[]) {
    const valid = keys.filter((key) => this.isValidPermission(key));
    this.roles.update((roles) =>
      roles.map((role) =>
        role.id === roleId ? { ...role, permissions: [...new Set(valid)] } : role,
      ),
    );
  }

  renameRole(id: number, libelle: string): string | false {
    const trimmed = libelle.trim();
    const role = this.roles().find((item) => item.id === id);
    if (!role || role.systeme || !trimmed) return false;
    if (
      this.roles().some(
        (item) => item.id !== id && item.libelle.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      return false;
    }

    const oldLibelle = role.libelle;
    this.roles.update((roles) =>
      roles.map((item) => (item.id === id ? { ...item, libelle: trimmed } : item)),
    );
    return oldLibelle;
  }

  deleteRole(id: number): string | undefined {
    const role = this.roles().find((item) => item.id === id);
    if (!role) return undefined;

    this.roles.update((roles) => roles.filter((item) => item.id !== id));
    return role.libelle;
  }

  togglePermission(roleId: number, key: string) {
    if (!this.isValidPermission(key)) return;

    this.roles.update((roles) =>
      roles.map((role) => {
        if (role.id !== roleId) return role;
        const has = role.permissions.includes(key);
        return {
          ...role,
          permissions: has
            ? role.permissions.filter((item) => item !== key)
            : [...role.permissions, key],
        };
      }),
    );
  }

  hasPermission(role: Role, key: string): boolean {
    return role.permissions.includes(key);
  }

  manualRoleLibelles(): string[] {
    return this.manualRoles().map((role) => role.libelle);
  }

  roleLibelles(): string[] {
    return this.roles().map((role) => role.libelle);
  }
}
