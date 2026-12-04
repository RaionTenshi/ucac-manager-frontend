import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminRolesService } from '../../admin-roles/admin-roles.service';
import { AdminUsersService } from '../admin-users.service';
import { UserDetailModal } from './user-detail-modal';

describe('UserDetailModal', () => {
  let component: UserDetailModal;
  let fixture: ComponentFixture<UserDetailModal>;
  let service: AdminUsersService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserDetailModal],
    }).compileComponents();

    service = TestBed.inject(AdminUsersService);
    fixture = TestBed.createComponent(UserDetailModal);
    component = fixture.componentInstance;
  });

  it('should not propose Administrateur as an assignable role', async () => {
    // Aloys Nguepi a déjà le rôle Administrateur attribué.
    const admin = service.users().find((user) => user.prenom === 'Aloys')!;
    fixture.componentRef.setInput('user', admin);
    await fixture.whenStable();

    expect(component.manualRoleOptions()).toContain('Administrateur');
    expect(component.assignableRoleOptions()).not.toContain('Administrateur');
    expect(component.assignableRoleOptions()).toContain('Référent');
    // Tous les rôles du catalogue sont attribuables, y compris les rôles déduits.
    expect(component.assignableRoleOptions()).toContain('Étudiant');
    expect(component.assignableRoleOptions()).toContain('Tuteur');
    expect(component.assignableRoleOptions()).toContain('Responsable de formation');
  });

  it('should show newly created roles in the assignable options', async () => {
    const rolesService = TestBed.inject(AdminRolesService);
    rolesService.createRole('CO_PILOTE', 'Co-pilote', 'Co-pilotage.');

    const user = service.users()[0];
    fixture.componentRef.setInput('user', user);
    await fixture.whenStable();

    expect(component.assignableRoleOptions()).toContain('Co-pilote');
  });

  it('should not flag an assigned Administrateur as unknown', async () => {
    const admin = service.users().find((user) => user.prenom === 'Aloys')!;
    fixture.componentRef.setInput('user', admin);
    await fixture.whenStable();

    expect(admin.rolesAttribues).toContain('Administrateur');
    expect(component.unknownAssignedRoles()).not.toContain('Administrateur');
  });
});
