import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminUsers } from './admin-users';

describe('AdminUsers', () => {
  let component: AdminUsers;
  let fixture: ComponentFixture<AdminUsers>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminUsers],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminUsers);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show the four tabs with counters', () => {
    expect(component.tabCounts()).toEqual({
      students: 9,
      parents: 4,
      permanents: 3,
      vacataires: 2,
    });
    expect(component.filteredUsers().map((user) => user.id)).toEqual([
      14, 5, 16, 12, 1, 17, 15, 6, 13,
    ]);

    component.setTab('permanents');
    expect(component.filteredUsers().map((user) => user.id)).toEqual([2, 8, 7]);
  });

  it('should filter parents and vacataires tabs', () => {
    component.setTab('parents');
    expect(component.filteredUsers().map((user) => user.id)).toEqual([11, 4, 10, 3]);

    component.setTab('vacataires');
    expect(component.filteredUsers().map((user) => user.id)).toEqual([9, 4]);
  });

  it('should create a student with linked parents in cascade', () => {
    const before = component.users().length;

    component.saveCreate({
      account: {
        nom: 'Etoa',
        prenom: 'Nina',
        email: 'nina.etoa@test.com',
        telephone1: '+237 600 00 00 01',
        status: true,
      },
      etudiant: {
        sexe: 'F',
        dateNaissance: '2004-05-10',
        lieuNaissance: 'Douala',
        nationalite: 'Camerounaise',
        site: 'Yaoundé',
        matricule: '26A100',
        progressions: [
          { anneePromoId: '2026-2027-x2031-x1', annee: '2026-2027', statut: 'En cours' },
        ],
      },
      parents: [
        { parentId: 2, typeParent: 'Tuteur' },
        {
          account: {
            nom: 'Etoa',
            prenom: 'Pierre',
            email: 'pierre.etoa@test.com',
            telephone1: '+237 600 00 00 02',
            status: true,
          },
          typeParent: 'Père',
        },
      ],
    });

    // L'étudiant + le nouveau compte parent ont été créés.
    expect(component.users().length).toBe(before + 2);

    const student = component.users().find((user) => user.nom === 'Etoa' && user.prenom === 'Nina');
    expect(student).toBeTruthy();

    // Le compte existant (id 2) est lié comme tuteur du nouvel étudiant.
    const aloys = component.users().find((user) => user.id === 2)!;
    expect(
      aloys.parentLiens.some(
        (link) => link.etudiantId === student!.id && link.typeParent === 'Tuteur',
      ),
    ).toBe(true);

    // Le nouveau compte père est lié aussi.
    const father = component
      .users()
      .find((user) => user.prenom === 'Pierre' && user.nom === 'Etoa')!;
    expect(
      father.parentLiens.some(
        (link) => link.etudiantId === student!.id && link.typeParent === 'Père',
      ),
    ).toBe(true);
  });

  it('should open the edit modal and save account changes', () => {
    component.openEdit(component.users()[0]);
    expect(component.editingUser()?.id).toBe(1);

    component.saveEdit({
      account: {
        nom: 'Mballa',
        prenom: 'Jean',
        email: 'jean.mballa@ucac-icam.org',
        telephone1: '+237 677 10 20 30',
        status: false,
      },
      etudiant: component.users()[0].etudiant,
    });

    const user = component.users()[0];
    expect(user.status).toBe(false);
    expect(user.etudiant?.matricule).toBe('24A001');
    expect(component.editingUserId()).toBeNull();
  });

  it('should toggle user status', () => {
    const user = component.users()[0];

    component.toggleStatus(user);

    expect(component.users()[0].status).toBe(false);
  });
});
