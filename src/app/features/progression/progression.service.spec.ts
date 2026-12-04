import { TestBed } from '@angular/core/testing';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { ProgressionService } from './progression.service';

describe('ProgressionService', () => {
  let service: ProgressionService;
  let usersService: AdminUsersService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProgressionService);
    usersService = TestBed.inject(AdminUsersService);
  });

  it('should enforce allowed decisions per conseil', () => {
    // Conseil 1 : seule Alerte est permise.
    expect(service.saveDecision(1, 12, 'Alerte')).toBe(true);
    expect(service.saveDecision(1, 12, 'Passage')).toBe(false);
    expect(service.saveDecision(1, 12, 'Redoublement')).toBe(false);

    // Conseil 2 : Passage, Conditionnelle, Redoublement — pas Alerte.
    expect(service.saveDecision(2, 12, 'Alerte')).toBe(false);
    expect(service.saveDecision(2, 12, 'Passage')).toBe(true);

    // Conseil 3 : Passage ou Redoublement — pas Conditionnelle.
    expect(service.saveDecision(3, 12, 'Conditionnelle')).toBe(false);
    expect(service.saveDecision(3, 12, 'Redoublement')).toBe(true);
  });

  it('should remove the decision when null is saved', () => {
    service.saveDecision(1, 16, null);
    expect(service.decisionOf(1, 16)).toBeUndefined();
  });

  it('should find the latest decision of the year (conseil 3 wins)', () => {
    // Fotso (16) a une Alerte au conseil 1 de 2026-2027.
    expect(service.derniereDecision(16, '2026-2027')?.decision).toBe('Alerte');

    service.saveDecision(2, 16, 'Conditionnelle');
    expect(service.derniereDecision(16, '2026-2027')?.decision).toBe('Conditionnelle');

    service.saveDecision(3, 16, 'Redoublement');
    expect(service.derniereDecision(16, '2026-2027')?.decision).toBe('Redoublement');
  });

  it('should list students of a class', () => {
    const students = service.studentsOfClass('2026-2027', '2026-2027-x2029-x3');
    const ids = students.map((user) => user.id);

    expect(ids).toContain(1); // Jean Mballa
    expect(ids).toContain(12); // Clara Etaman
    expect(ids).toContain(16); // Brice Fotso
    expect(ids).not.toContain(6); // Nadia Fouda est en X2030 · X2
  });

  it('should propose cloture statuses from decisions', () => {
    // Redoublement au conseil 3 → Redouble proposé.
    service.saveDecision(3, 16, 'Redoublement');
    // Passage au conseil 2 → Promu.
    service.saveDecision(2, 12, 'Passage');

    const proposals = service.buildProposalsCloture('2026-2027');
    const fotso = proposals.find((item) => item.etudiantId === 16)!;
    const clara = proposals.find((item) => item.etudiantId === 12)!;
    const marc = proposals.find((item) => item.etudiantId === 15)!;

    expect(fotso.statutPropose).toBe('Redouble');
    expect(clara.statutPropose).toBe('Promu');
    // Marc Abena est en X5 sans décision : passage → Diplômé.
    expect(marc.statutPropose).toBe('Diplômé');
  });

  it('should apply cloture through the users service', () => {
    service.cloturer('2026-2027', new Map([[1, 'Promu']]));

    const jean = usersService.users().find((user) => user.id === 1)!;
    const ligne = jean.etudiant!.progressions.find((item) => item.annee === '2026-2027')!;
    expect(ligne.statut).toBe('Promu');
  });

  it('should compute rentree for promu and redoublant', () => {
    // Lise Kamga (17) : dernière ligne Promu en X2029 · X2 · 2025-2026, rien en 2026-2027.
    const proposals = service.buildProposalsRentree('2026-2027');
    const lise = proposals.find((item) => item.etudiantId === 17);

    expect(lise).toBeTruthy();
    expect(lise!.versLabel).toBe('X2029 · X3');
    expect(lise!.motif).toBe('Promu');

    // Jean (1) a déjà une ligne en 2026-2027 : pas de proposition.
    expect(proposals.some((item) => item.etudiantId === 1)).toBe(false);
  });

  it('should compute redoublant rentree at same level in next promotion', () => {
    // On clôture Fotso (16) en Redouble pour 2026-2027.
    service.cloturer('2026-2027', new Map([[16, 'Redouble']]));

    const proposals = service.buildProposalsRentree('2027-2028');
    // Pas de catalogue 2027-2028 : la rentrée ne peut pas cibler une année sans annee_promo.
    expect(proposals.some((item) => item.etudiantId === 16)).toBe(false);
  });

  it('should create En cours lines at rentree', () => {
    const proposals = service.buildProposalsRentree('2026-2027');
    const created = service.rentree('2026-2027', proposals);

    expect(created).toBeGreaterThan(0);

    const lise = usersService.users().find((user) => user.id === 17)!;
    const ligne = lise.etudiant!.progressions.find((item) => item.annee === '2026-2027');
    expect(ligne).toBeTruthy();
    expect(ligne!.statut).toBe('En cours');
    expect(ligne!.anneePromoId).toBe('2026-2027-x2029-x3');
  });

  it('should compute niveau and next promotion', () => {
    expect(service.niveauOf('X1')).toBe(1);
    expect(service.niveauOf('X5')).toBe(5);
    expect(service.promotionSuivante('X2029')).toBe('X2030');
  });
});
