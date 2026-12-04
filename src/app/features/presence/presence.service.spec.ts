import { TestBed } from '@angular/core/testing';
import { SessionDraft } from './presence.model';
import { PresenceService } from './presence.service';

const DRAFT: SessionDraft = {
  type: 'normale',
  cours: 'Programmation',
  anneePromoId: '2026-2027-x2029-x3',
  date: '2026-11-20',
  heureDebut: '08:00',
  heureFin: '10:00',
};

describe('PresenceService', () => {
  let service: PresenceService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PresenceService);
  });

  it('crée une session planifiée avec un code unique à 5 chiffres', () => {
    const session = service.createSession({ ...DRAFT });
    expect(session).not.toBeNull();
    expect(session!.statut).toBe('scheduled');
    expect(session!.code).toMatch(/^\d{5}$/);
    const codes = service.sessions().map((item) => item.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('refuse un cours vide ou hors liste, une heure invalide ou une classe inconnue', () => {
    expect(service.createSession({ ...DRAFT, cours: '  ' })).toBeNull();
    expect(service.createSession({ ...DRAFT, cours: 'Cours inventé' })).toBeNull();
    expect(service.createSession({ ...DRAFT, heureFin: '07:00' })).toBeNull();
    expect(service.createSession({ ...DRAFT, anneePromoId: 'inconnu' })).toBeNull();
    expect(service.sessions().filter((s) => s.cours === 'Cours inventé').length).toBe(0);
  });

  it('une session AECR est acceptée sans cours et nommée « AECR »', () => {
    const session = service.createSession({ ...DRAFT, type: 'aecr', cours: '' });
    expect(session).not.toBeNull();
    expect(session!.cours).toBe('AECR');
    expect(session!.type).toBe('aecr');
  });

  it('une série AECR de 3 occurrences porte le type et le nom AECR', () => {
    const creees = service.createSessionSeries({ ...DRAFT, type: 'aecr', cours: '' }, [
      { date: '2026-11-20', heureDebut: '13:00', heureFin: '17:00' },
      { date: '2026-11-27', heureDebut: '13:00', heureFin: '17:00' },
      { date: '2026-12-04', heureDebut: '13:00', heureFin: '17:00' },
    ]);
    expect(creees).not.toBeNull();
    expect(creees!.length).toBe(3);
    expect(creees!.every((s) => s.type === 'aecr' && s.cours === 'AECR')).toBe(true);
  });

  it('modifie une session existante', () => {
    expect(service.updateSession(1, { ...DRAFT, cours: 'Réseaux' })).toBe(true);
    expect(service.sessions().find((s) => s.id === 1)?.cours).toBe('Réseaux');
  });

  it('supprime une session et ses marquages', () => {
    service.deleteSession(1);
    expect(service.sessions().some((s) => s.id === 1)).toBe(false);
    expect(service.marquages().some((m) => m.sessionId === 1)).toBe(false);
  });

  it('fait le cycle de vie ouverte/fermée/rouverte', () => {
    service.setSessionStatut(1, 'closed');
    expect(service.sessions().find((s) => s.id === 1)?.statut).toBe('closed');
    service.setSessionStatut(1, 'open');
    expect(service.sessions().find((s) => s.id === 1)?.statut).toBe('open');
  });

  it('trouve les 4 étudiants de la classe de la session', () => {
    const session = service.sessions().find((s) => s.id === 1)!;
    const students = service.studentsOfSession(session);
    expect(students.length).toBe(4);
    expect(students.map((s) => s.id)).toContain(1);
  });

  it('compte présents et retards comme présents', () => {
    const session = service.sessions().find((s) => s.id === 1)!;
    expect(service.attendanceCount(session)).toEqual({ presents: 2, total: 4 });
  });

  it('marque et efface la présence d’un étudiant', () => {
    service.markAs(1, 13, 'Present');
    expect(service.marquageOf(1, 13)?.statut).toBe('Present');
    service.markAs(1, 13, 'Absent');
    expect(service.marquageOf(1, 13)?.statut).toBe('Absent');
    service.markAs(1, 13, null);
    expect(service.marquageOf(1, 13)).toBeUndefined();
  });

  it('crée une session avec le code saisi', () => {
    const session = service.createSession({ ...DRAFT, code: '99887' });
    expect(session?.code).toBe('99887');
  });

  it('refuse un code en mauvais format ou en doublon', () => {
    expect(service.createSession({ ...DRAFT, code: '123' })).toBeNull();
    expect(service.createSession({ ...DRAFT, code: 'abcde' })).toBeNull();
    expect(service.createSession({ ...DRAFT, code: '12345' })).toBeNull(); // déjà pris
  });

  it('crée une série de 3 occurrences avec des codes distincts', () => {
    const creees = service.createSessionSeries({ ...DRAFT, code: '77777' }, [
      { date: '2026-11-20', heureDebut: '08:00', heureFin: '10:00' },
      { date: '2026-11-27', heureDebut: '08:00', heureFin: '10:00' },
      { date: '2026-12-04', heureDebut: '14:00', heureFin: '16:00' },
    ]);
    expect(creees).not.toBeNull();
    expect(creees!.length).toBe(3);
    expect(creees!.every((s) => s.cours === 'Programmation')).toBe(true);
    expect(creees!.every((s) => s.statut === 'scheduled')).toBe(true);
    expect(creees![0].code).toBe('77777');
    const codes = creees!.map((s) => s.code);
    expect(new Set(codes).size).toBe(3);
    expect(creees![2].date).toBe('2026-12-04');
  });

  it('refuse une série avec une occurrence invalide', () => {
    const creees = service.createSessionSeries({ ...DRAFT }, [
      { date: '2026-11-20', heureDebut: '08:00', heureFin: '10:00' },
      { date: '2026-11-27', heureDebut: '10:00', heureFin: '08:00' },
    ]);
    expect(creees).toBeNull();
  });

  it('construit le registre avec les non marqués en statut null', () => {
    const rows = service.buildRegister().filter((row) => row.session.id === 1);
    expect(rows.length).toBe(4);
    expect(rows.filter((row) => row.statut === null).length).toBe(2);
    expect(rows.find((row) => row.etudiantId === 1)?.statut).toBe('Present');
  });
});
