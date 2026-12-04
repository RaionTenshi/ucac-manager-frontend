import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminRoles } from './admin-roles';
import { MODULE_OPTIONS } from './admin-roles.data';

describe('AdminRoles', () => {
  let component: AdminRoles;
  let fixture: ComponentFixture<AdminRoles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminRoles],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminRoles);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should list users carrying a selected role', () => {
    const admin = component.roles().find((role) => role.code === 'ADMINISTRATEUR')!;
    component.selectRole(admin);

    expect(component.selectedRole()?.id).toBe(admin.id);
    expect(component.usersOfSelectedRole()).toContain('Aloys Nguepi');

    component.selectRole(admin);
    expect(component.selectedRole()).toBeNull();
  });

  it('should create a role through the modal and switch to its permissions', () => {
    component.openCreate();
    component.formCode.set('CO_PILOTE');
    component.formLibelle.set('Co-pilote');
    component.formDescription.set('Co-pilotage d’une promotion.');
    component.submitCreate();

    expect(component.modalOpen()).toBe(false);
    expect(component.roles().some((role) => role.code === 'CO_PILOTE')).toBe(true);
    expect(component.view()).toBe('permissions');
    expect(component.editingRole()?.code).toBe('CO_PILOTE');
  });

  it('should reject duplicate role creation', () => {
    component.openCreate();
    component.formCode.set('REFERENT');
    component.formLibelle.set('Référent');
    component.submitCreate();

    expect(component.modalOpen()).toBe(true);
    expect(component.formError()).toContain('existe déjà');
  });

  it('should delete a manual role and clean it from users', () => {
    const referent = component.roles().find((role) => role.code === 'REFERENT')!;

    expect(
      component.usersService.users().some((user) => user.rolesAttribues.includes('Référent')),
    ).toBe(true);

    component.deleteRole(referent);

    expect(component.roles().some((role) => role.code === 'REFERENT')).toBe(false);
    expect(
      component.usersService.users().some((user) => user.rolesAttribues.includes('Référent')),
    ).toBe(false);
  });

  it('should delete a system role and clean it from users', () => {
    const admin = component.roles().find((role) => role.code === 'ADMINISTRATEUR')!;

    expect(
      component.usersService.users().some((user) => user.rolesAttribues.includes('Administrateur')),
    ).toBe(true);

    component.deleteRole(admin);

    expect(component.roles().some((role) => role.code === 'ADMINISTRATEUR')).toBe(false);
    expect(
      component.usersService.users().some((user) => user.rolesAttribues.includes('Administrateur')),
    ).toBe(false);
  });

  it('should edit permissions as a draft then save them', () => {
    const etudiant = component.roles().find((role) => role.code === 'ETUDIANT')!;
    const before = etudiant.permissions.length;

    component.openPermissions(etudiant);
    expect(component.view()).toBe('permissions');

    component.toggleDraft('utilisateurs', 'delete');
    expect(component.draftHas('utilisateurs', 'delete')).toBe(true);
    // Le rôle n'est pas encore modifié tant qu'on n'enregistre pas.
    expect(component.roles().find((role) => role.id === etudiant.id)!.permissions.length).toBe(
      before,
    );

    component.savePermissions();
    expect(component.permissionsSaved()).toBe(true);
    expect(component.roles().find((role) => role.id === etudiant.id)!.permissions).toContain(
      'utilisateurs:delete',
    );
  });

  it('should toggle a whole module at once', () => {
    const referent = component.roles().find((role) => role.code === 'REFERENT')!;
    const module = MODULE_OPTIONS[0];

    component.openPermissions(referent);
    component.draft.set(new Set());

    component.toggleModule(module);
    expect(component.moduleFullyChecked(module)).toBe(true);

    component.toggleModule(module);
    expect(component.moduleFullyChecked(module)).toBe(false);
  });
});
