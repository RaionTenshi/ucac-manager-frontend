import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { Progression } from './progression';

describe('Progression', () => {
  let component: Progression;
  let fixture: ComponentFixture<Progression>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Progression],
    }).compileComponents();

    fixture = TestBed.createComponent(Progression);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create with class selectors initialized', () => {
    expect(component).toBeTruthy();
    expect(component.selectedAnnee()).toBe('2026-2027');
    expect(component.selectedAnneePromoId()).toBeTruthy();
  });

  it('should list students of the selected class', () => {
    component.setAnnee('2026-2027');
    component.setAnneePromo('2026-2027-x2029-x3');

    const ids = component.studentsOfClass().map((user) => user.id);
    expect(ids).toContain(1);
    expect(ids).toContain(16);
    expect(component.statutOf(1)).toBe('En cours');
  });

  it('should save conseil decisions from drafts', () => {
    component.setAnnee('2026-2027');
    component.setAnneePromo('2026-2027-x2029-x3');

    const conseil2 = component.conseilsOfClass().find((item) => item.numero === 2)!;
    component.selectConseil(conseil2.id);

    component.setDraftDecision(12, 'Passage');
    component.setDraftObservation(12, 'Bon travail.');
    component.saveConseil();

    expect(component.conseilSaved()).toBe(true);
    expect(component.service.decisionOf(conseil2.id, 12)?.decision).toBe('Passage');
    expect(component.service.decisionOf(conseil2.id, 12)?.observation).toBe('Bon travail.');
  });

  it('should not allow decisions outside the conseil rules', () => {
    component.setAnnee('2026-2027');
    component.setAnneePromo('2026-2027-x2029-x3');

    const conseil1 = component.conseilsOfClass().find((item) => item.numero === 1)!;
    component.selectConseil(conseil1.id);

    // « Passage » n'est pas permis au conseil 1 : la sauvegarde l'ignore.
    component.setDraftDecision(12, 'Passage');
    component.saveConseil();

    expect(component.service.decisionOf(conseil1.id, 12)).toBeUndefined();
  });

  it('should apply cloture from the tab', () => {
    component.clotureAnnee.set('2026-2027');
    component.loadCloture();

    expect(component.clotureProposals().length).toBeGreaterThan(0);

    component.setClotureChoice(1, 'Promu');
    component.appliquerCloture();

    expect(component.clotureDone()).not.toBeNull();
    const jean = TestBed.inject(AdminUsersService)
      .users()
      .find((user) => user.id === 1)!;
    expect(jean.etudiant!.progressions.find((item) => item.annee === '2026-2027')!.statut).toBe(
      'Promu',
    );
  });

  it('should apply rentree from the tab', () => {
    component.rentreeAnnee.set('2026-2027');
    component.loadRentree();

    expect(component.rentreeProposals().some((item) => item.etudiantId === 17)).toBe(true);

    component.appliquerRentree();

    expect(component.rentreeDone()).toBeGreaterThan(0);
    expect(component.rentreeProposals().length).toBe(0);
  });
});
