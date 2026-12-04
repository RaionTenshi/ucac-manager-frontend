import { TestBed } from '@angular/core/testing';
import { AccountDraft, AdminUserDraft, StudentProfile } from './admin-users.model';
import { AdminUsersService } from './admin-users.service';

describe('AdminUsersService', () => {
  let service: AdminUsersService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AdminUsersService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should create an active user account', () => {
    service.create(emptyDraft());

    const created = service.users().at(-1);
    expect(service.users().length).toBe(18);
    expect(created?.status).toBe(true);
    expect(created?.nom).toBe('Nouveau Compte');
    expect(service.profilesOf(created!)).toEqual([]);
  });

  it('should create a student with a first progression', () => {
    service.create({
      ...emptyDraft(),
      etudiant: studentProfile(),
    });

    const created = service.users().at(-1);
    expect(created).toBeTruthy();
    if (!created) return;

    expect(service.profilesOf(created)).toContain('Étudiant');
    expect(service.entryYearOf(created)).toBe('2026-2027');
    expect(service.currentPromotionOf(created)).toBe('X2031 • X1');
    expect(service.studentSituationOf(created)).toBe('En cours');
    expect(service.effectiveRolesOf(created)).toContain('Étudiant');
  });

  it('should deduce a parent profile from parent links', () => {
    service.create({
      ...emptyDraft(),
      parentLiens: [{ etudiantId: 6, typeParent: 'Père' }],
    });

    const created = service.users().at(-1);
    expect(created).toBeTruthy();
    if (!created) return;

    expect(service.profilesOf(created)).toEqual(['Parent']);
    expect(service.effectiveRolesOf(created)).toEqual(['Parent']);
  });

  it('should expose derived permanent roles and departments', () => {
    const permanent = service.users()[1];

    expect(service.departmentsOf(permanent)).toEqual(['X']);
    expect(service.effectiveRolesOf(permanent)).toEqual([
      'Permanent',
      'Tuteur',
      'Responsable de formation',
      'Administrateur',
    ]);
  });

  it('should return no effective role for an inactive account', () => {
    const inactiveUser = service.users()[4];

    expect(service.profilesOf(inactiveUser)).toEqual(['Étudiant']);
    expect(service.effectiveRolesOf(inactiveUser)).toEqual([]);
  });

  it('should stop the student role after a terminal progression', () => {
    service.toggleStatus(5);
    const formerStudent = service.users()[4];

    expect(formerStudent.status).toBe(true);
    expect(service.profilesOf(formerStudent)).toEqual(['Étudiant']);
    expect(service.effectiveRolesOf(formerStudent)).toEqual(['Référent']);
  });

  it('should toggle a user status without deleting it', () => {
    const user = service.users()[0];
    const initialStatus = user.status;

    service.toggleStatus(user.id);

    expect(service.users().find((item) => item.id === user.id)?.status).toBe(!initialStatus);
    expect(service.users().length).toBe(17);
  });

  it('should keep catalog roles, including deduced ones, in assigned roles', () => {
    service.updateAssignedRoles(1, ['Référent', 'Tuteur', 'Responsable de formation', 'Inconnu']);

    expect(service.users()[0].rolesAttribues).toEqual([
      'Référent',
      'Tuteur',
      'Responsable de formation',
    ]);
  });

  it('should reject a second father for a student', () => {
    service.addParentAccountAndLink(accountDraft(), {
      etudiantId: 1,
      typeParent: 'Père',
    });

    expect(service.users().length).toBe(17);
    expect(service.parentTypeTaken(1, 'Père')).toBe(true);
  });

  it('should not add a progression after a terminal status', () => {
    service.toggleStatus(5);
    service.addProgression(5, {
      anneePromoId: '2026-2027-x2027-x5',
      annee: '2026-2027',
      statut: 'En cours',
    });

    expect(service.users()[4].etudiant?.progressions.length).toBe(1);
  });
});

function accountDraft(): AccountDraft {
  return {
    nom: 'Nouveau Compte',
    prenom: '',
    email: 'nouveau.compte@example.com',
    telephone1: '+237 600 00 00 01',
    status: true,
  };
}

function emptyDraft(): AdminUserDraft {
  return {
    ...accountDraft(),
    parentLiens: [],
    rolesAttribues: [],
  };
}

function studentProfile(): StudentProfile {
  return {
    sexe: 'F',
    dateNaissance: '2005-01-10',
    lieuNaissance: 'Yaoundé',
    nationalite: 'Camerounaise',
    site: 'Yaoundé',
    matricule: '26A001',
    progressions: [
      {
        anneePromoId: '2026-2027-x2031-x1',
        annee: '2026-2027',
        statut: 'En cours',
      },
    ],
  };
}
