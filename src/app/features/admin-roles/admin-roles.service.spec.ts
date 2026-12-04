import { TestBed } from '@angular/core/testing';
import { AdminRolesService } from './admin-roles.service';

describe('AdminRolesService', () => {
  let service: AdminRolesService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AdminRolesService);
  });

  it('should expose system and manual roles', () => {
    const systeme = service.roles().filter((role) => role.systeme);
    expect(systeme.length).toBe(7);
    expect(service.manualRoleLibelles()).toEqual(['Administrateur', 'Référent', 'Assistante']);
  });

  it('should create a manual role with a normalized unique code', () => {
    const role = service.createRole('référent pédagogique', 'Référent pédagogique', 'Desc');

    expect(role).toBeTruthy();
    expect(role!.code).toBe('REFERENT_PEDAGOGIQUE');
    expect(role!.modeAttribution).toBe('manuel');
    expect(role!.systeme).toBe(false);
    expect(role!.description).toBe('Desc');

    expect(service.createRole('REFERENT_PEDAGOGIQUE', 'Autre', '')).toBeUndefined();
    expect(service.createRole('AUTRE', 'référent pédagogique', '')).toBeUndefined();
  });

  it('should not rename system roles but can delete them', () => {
    const admin = service.roles().find((role) => role.code === 'ADMINISTRATEUR')!;

    expect(service.renameRole(admin.id, 'Super admin')).toBe(false);

    expect(service.deleteRole(admin.id)).toBe('Administrateur');
    expect(service.roles().some((role) => role.id === admin.id)).toBe(false);
  });

  it('should rename and delete manual roles', () => {
    const referent = service.roles().find((role) => role.code === 'REFERENT')!;

    const oldLibelle = service.renameRole(referent.id, 'Référent pédago');
    expect(oldLibelle).toBe('Référent');
    expect(service.roles().find((role) => role.id === referent.id)!.libelle).toBe(
      'Référent pédago',
    );

    expect(service.deleteRole(referent.id)).toBe('Référent pédago');
    expect(service.roles().some((role) => role.id === referent.id)).toBe(false);
  });

  it('should replace permissions in bulk, ignoring invalid keys', () => {
    const etudiant = service.roles().find((role) => role.code === 'ETUDIANT')!;

    service.setPermissions(etudiant.id, ['notes:read', 'inconnu:read', 'notes:read']);

    const updated = service.roles().find((role) => role.id === etudiant.id)!;
    expect(updated.permissions).toEqual(['notes:read']);
  });

  it('should toggle permissions on any role, including system ones', () => {
    const etudiant = service.roles().find((role) => role.code === 'ETUDIANT')!;

    expect(service.hasPermission(etudiant, 'utilisateurs:delete')).toBe(false);
    service.togglePermission(etudiant.id, 'utilisateurs:delete');

    const updated = service.roles().find((role) => role.id === etudiant.id)!;
    expect(service.hasPermission(updated, 'utilisateurs:delete')).toBe(true);

    service.togglePermission(etudiant.id, 'utilisateurs:delete');
    const reverted = service.roles().find((role) => role.id === etudiant.id)!;
    expect(service.hasPermission(reverted, 'utilisateurs:delete')).toBe(false);
  });
});
