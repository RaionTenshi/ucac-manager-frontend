import { TestBed } from '@angular/core/testing';
import { Presence } from './presence';

describe('Presence page', () => {
  let component: Presence;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Presence] });
    component = TestBed.createComponent(Presence).componentInstance;
  });

  it('se crée avec l’onglet sessions par défaut', () => {
    expect(component).toBeTruthy();
    expect(component.tab()).toBe('sessions');
  });

  it('compte les sessions par statut pour les chips', () => {
    expect(component.sessionCount('all')).toBe(6);
    expect(component.sessionCount('open')).toBe(2);
    expect(component.sessionCount('scheduled')).toBe(2);
    expect(component.sessionCount('closed')).toBe(2);
  });

  it('filtre les sessions par recherche', () => {
    component.sessionSearch.set('cyber');
    expect(component.filteredSessions().length).toBe(1);
    expect(component.filteredSessions()[0].cours).toBe('Cybersécurité');
  });

  it('calcule le taux de présence de la session ouverte', () => {
    const session = component.service.sessions().find((s) => s.id === 1)!;
    expect(component.attendanceRate(session)).toBe(50);
  });

  it('crée une session via la modale et la liste grandit', () => {
    component.openCreate();
    component.updateDraft('cours', 'Base de données');
    component.updateDraft('anneePromoId', '2026-2027-x2029-x3');
    component.updateDraft('date', '2026-11-25');
    component.saveSession();
    expect(component.modalOpen()).toBe(false);
    expect(component.service.sessions().some((s) => s.cours === 'Base de données')).toBe(true);
  });

  it('affiche une erreur dans la modale si le formulaire est invalide', () => {
    component.openCreate();
    component.saveSession();
    expect(component.modalOpen()).toBe(true);
    expect(component.modalError()).toBeTruthy();
  });

  it('« Voir les présences » bascule sur le registre filtré sur la session', () => {
    const session = component.service.sessions().find((s) => s.id === 1)!;
    component.viewAttendance(session);
    expect(component.tab()).toBe('registre');
    expect(component.filterSessionId()).toBe(1);
    expect(component.filteredRegister().length).toBe(4);
  });

  it('le registre filtre par statut non marqué', () => {
    component.presenceFilter.set('unmarked');
    const rows = component.filteredRegister();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.statut === null)).toBe(true);
  });

  it('le marquage depuis le registre met à jour la ligne', () => {
    const row = component.register().find((r) => r.session.id === 1 && r.etudiantId === 13)!;
    component.markAs(row, 'Present');
    const updated = component.register().find((r) => r.session.id === 1 && r.etudiantId === 13)!;
    expect(updated.statut).toBe('Present');
    expect(updated.markedAt).not.toBeNull();
  });

  it('passe un étudiant de Présent à Absent dans le registre', () => {
    const row = component.register().find((r) => r.session.id === 1 && r.etudiantId === 1)!;
    expect(row.statut).toBe('Present');
    component.markAs(row, 'Absent');
    const updated = component.register().find((r) => r.session.id === 1 && r.etudiantId === 1)!;
    expect(updated.statut).toBe('Absent');
  });

  it('choisir « normale » vide les occurrences, « AECR » permet la répétition', () => {
    component.openCreate();
    component.setType('aecr');
    component.setOccurrenceCount(3);
    expect(component.occurrences().length).toBe(2);
    component.setType('normale');
    expect(component.occurrences().length).toBe(0);
  });

  it('le mock contient une série AECR visible', () => {
    const aecr = component.service.sessions().filter((s) => s.type === 'aecr');
    expect(aecr.length).toBe(2);
    expect(aecr.every((s) => s.cours === 'AECR')).toBe(true);
  });

  it('la sélection de la promotion filtre les classes proposées', () => {
    component.setPromotion('X2029');
    const classes = component.classesOfPromotion();
    expect(classes.length).toBeGreaterThan(0);
    expect(classes.every((option) => option.promotion === 'X2029')).toBe(true);
    expect(component.draft().anneePromoId).toBe('');
  });

  it('crée 3 sessions quand 3 occurrences sont demandées', () => {
    component.openCreate();
    component.updateDraft('cours', 'Mathématiques');
    component.setPromotion('X2029');
    component.updateDraft('anneePromoId', '2026-2027-x2029-x3');
    component.updateDraft('date', '2026-11-20');
    component.setOccurrenceCount(3);
    expect(component.occurrences().length).toBe(2);
    component.updateOccurrence(0, 'date', '2026-11-27');
    component.updateOccurrence(1, 'date', '2026-12-04');
    const avant = component.service.sessions().length;
    component.saveSession();
    expect(component.service.sessions().length).toBe(avant + 3);
    expect(component.confirmation()?.length).toBe(3);
  });

  it('le cycle Fermer/Ouvrir/Rouvrir suit le statut', () => {
    const open = component.service.sessions().find((s) => s.id === 1)!;
    expect(component.cycleAction(open).label).toBe('Fermer');
    const scheduled = component.service.sessions().find((s) => s.id === 2)!;
    expect(component.cycleAction(scheduled).label).toBe('Ouvrir');
    const closed = component.service.sessions().find((s) => s.id === 3)!;
    expect(component.cycleAction(closed).label).toBe('Rouvrir');
    expect(component.cycleAction(open).icon).toBe('lock');
    expect(component.cycleAction(scheduled).icon).toBe('lock_open');
    expect(component.cycleAction(closed).icon).toBe('restart_alt');
  });
});
