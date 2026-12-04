import { UpperCasePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Auth } from '../../core/auth/auth';
import { HasPermission } from '../../shared/directives/has-permission.directive';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { ACTION_OPTIONS, MODULE_OPTIONS } from './admin-roles.data';
import { ModuleOption, Role } from './admin-roles.model';
import { AdminRolesService } from './admin-roles.service';

const ACTION_VERBS: Record<string, string> = {
  create: 'créer',
  read: 'voir',
  update: 'modifier',
  delete: 'supprimer',
};

@Component({
  imports: [HasPermission, UpperCasePipe],
  selector: 'app-admin-roles',
  styleUrl: './admin-roles.scss',
  templateUrl: './admin-roles.html',
})
export class AdminRoles {
  service = inject(AdminRolesService);
  usersService = inject(AdminUsersService);
  private auth = inject(Auth);

  canUpdate = this.auth.can('roles', 'update');

  moduleOptions = MODULE_OPTIONS;
  actionOptions = ACTION_OPTIONS;

  view = signal<'list' | 'permissions'>('list');

  // ---- Utilisateurs par rôle ----

  selectedRoleId = signal<number | null>(null);

  roles = this.service.roles;

  usersByRole = computed(() => {
    const map = new Map<string, string[]>();
    for (const user of this.usersService.users()) {
      for (const role of this.usersService.effectiveRolesOf(user)) {
        const list = map.get(role) ?? [];
        list.push(this.usersService.displayName(user));
        map.set(role, list);
      }
    }
    return map;
  });

  selectedRole = computed(
    () => this.roles().find((role) => role.id === this.selectedRoleId()) ?? null,
  );

  usersOfSelectedRole = computed(() => {
    const role = this.selectedRole();
    if (!role) return [];
    return (this.usersByRole().get(role.libelle) ?? []).sort((a, b) => a.localeCompare(b, 'fr'));
  });

  userCount(role: Role): number {
    return this.usersByRole().get(role.libelle)?.length ?? 0;
  }

  selectRole(role: Role) {
    this.selectedRoleId.set(this.selectedRoleId() === role.id ? null : role.id);
  }

  // ---- Modale d'ajout ----

  modalOpen = signal(false);
  formCode = signal('');
  formLibelle = signal('');
  formDescription = signal('');
  formError = signal('');

  openCreate() {
    this.formCode.set('');
    this.formLibelle.set('');
    this.formDescription.set('');
    this.formError.set('');
    this.modalOpen.set(true);
  }

  closeModal() {
    this.modalOpen.set(false);
  }

  submitCreate() {
    const code = this.formCode().trim();
    const libelle = this.formLibelle().trim();
    if (!code || !libelle) {
      this.formError.set('Le code et le libellé sont obligatoires.');
      return;
    }

    const role = this.service.createRole(code, libelle, this.formDescription());
    if (!role) {
      this.formError.set('Un rôle avec ce code ou ce libellé existe déjà.');
      return;
    }

    this.closeModal();
    // « Vous choisirez ses permissions juste après. »
    this.openPermissions(role);
  }

  // ---- Suppression ----

  deleteRole(role: Role) {
    const libelle = this.service.deleteRole(role.id);
    if (!libelle) return;

    this.usersService.removeAssignedRoleEverywhere(libelle);
    if (this.selectedRoleId() === role.id) this.selectedRoleId.set(null);
  }

  // ---- Édition des permissions ----

  editingRoleId = signal<number | null>(null);
  draft = signal<Set<string>>(new Set());
  permissionsSaved = signal(false);

  editingRole = computed(
    () => this.roles().find((role) => role.id === this.editingRoleId()) ?? null,
  );

  openPermissions(role: Role) {
    this.editingRoleId.set(role.id);
    this.draft.set(new Set(role.permissions));
    this.permissionsSaved.set(false);
    this.view.set('permissions');
  }

  backToList() {
    this.view.set('list');
    this.editingRoleId.set(null);
  }

  draftHas(moduleId: string, actionId: string): boolean {
    return this.draft().has(`${moduleId}:${actionId}`);
  }

  toggleDraft(moduleId: string, actionId: string) {
    const key = `${moduleId}:${actionId}`;
    this.permissionsSaved.set(false);
    this.draft.update((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  moduleFullyChecked(module: ModuleOption): boolean {
    return this.actionOptions.every((action) => this.draftHas(module.id, action.id));
  }

  toggleModule(module: ModuleOption) {
    const keys = this.actionOptions.map((action) => `${module.id}:${action.id}`);
    const allChecked = this.moduleFullyChecked(module);
    this.permissionsSaved.set(false);
    this.draft.update((current) => {
      const next = new Set(current);
      for (const key of keys) {
        if (allChecked) next.delete(key);
        else next.add(key);
      }
      return next;
    });
  }

  permissionDescription(module: ModuleOption, actionId: string): string {
    const verb = ACTION_VERBS[actionId] ?? actionId;
    return `Permet de ${verb} les données du module ${module.label}.`;
  }

  savePermissions() {
    const role = this.editingRole();
    if (!role) return;

    this.service.setPermissions(role.id, [...this.draft()]);
    this.permissionsSaved.set(true);
  }
}
