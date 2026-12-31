import { computed, inject, Service } from '@angular/core';
import { Grant } from '@core/auth/models/grant';
import { Permission, PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Role } from '../models/role';

/**
 * Ce que l'utilisateur peut faire dans ce module, avec les mêmes règles que le backend. Un confort
 * pour montrer ou fermer un bouton : le serveur vérifie toujours.
 */
@Service()
export class AccessRights {
  private readonly account = inject(CurrentAccount);

  readonly administrator = computed(() => this.account.user()?.administrator ?? false);
  readonly canInvite = this.forSchool(PERMISSIONS.inviteUsers);
  readonly canSwitchAccounts = this.forSchool(PERMISSIONS.switchAccounts);
  readonly canAssign = this.forSchool(PERMISSIONS.assignRoles);
  readonly canCreateRoles = this.forSchool(PERMISSIONS.createRoles);
  readonly canUpdateRoles = this.forSchool(PERMISSIONS.updateRoles);
  readonly canDeleteRoles = this.forSchool(PERMISSIONS.deleteRoles);
  readonly canReadRoles = computed(
    () => this.canCreateRoles() || this.canUpdateRoles() || this.canAssign(),
  );
  readonly canViewStructure = computed(() => this.account.has(PERMISSIONS.viewStructure));

  isOwn(accountId: number): boolean {
    return this.account.user()?.accountId === accountId;
  }

  /** Personne ne donne plus de droits qu'il n'en a (ACC-13) : toute l'école, ou exactement le même. */
  mayGive(grant: Grant): boolean {
    return (
      this.administrator() ||
      (this.account.user()?.grants ?? []).some(
        (own) =>
          own.permission === grant.permission &&
          (own.scope === 'SCHOOL' ||
            (own.scope === grant.scope && own.targetId === grant.targetId)),
      )
    );
  }

  mayGiveRole(role: Role): boolean {
    return role.allRights
      ? this.administrator()
      : role.grants.every((grant) => this.mayGive(grant));
  }

  private forSchool(permission: Permission) {
    return computed(() => this.account.can(permission, {}));
  }
}
