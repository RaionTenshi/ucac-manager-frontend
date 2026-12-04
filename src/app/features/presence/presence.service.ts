import { inject, Injectable, signal } from '@angular/core';
import { AdminUser } from '../admin-users/admin-users.model';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { COURS_OPTIONS, MOCK_MARQUAGES, MOCK_SESSIONS } from './presence.data';
import {
  MarquagePresence,
  OccurrenceDraft,
  PresenceRow,
  PresenceStatut,
  SessionDraft,
  SessionPresence,
  SessionStatut,
} from './presence.model';

@Injectable({ providedIn: 'root' })
export class PresenceService {
  private usersService = inject(AdminUsersService);

  readonly sessions = signal<SessionPresence[]>([...MOCK_SESSIONS]);
  readonly marquages = signal<MarquagePresence[]>([...MOCK_MARQUAGES]);

  // ---- Sessions : CRUD ----

  createSession(draft: SessionDraft): SessionPresence | null {
    const erreur = this.validateDraft(draft);
    if (erreur) return null;
    const session: SessionPresence = {
      id: Math.max(0, ...this.sessions().map((item) => item.id)) + 1,
      statut: 'scheduled',
      ...draft,
      code: draft.code?.trim() || this.generateCode(),
      cours: this.coursEffectif(draft),
    };
    this.sessions.update((sessions) => [...sessions, session]);
    return session;
  }

  /**
   * Crée une série de sessions : une par occurrence (même cours + même classe).
   * La première occurrence reprend le code saisi s'il est valide ; les autres
   * reçoivent chacune un code généré distinct.
   * Retourne null si une occurrence est invalide.
   */
  createSessionSeries(
    draft: SessionDraft,
    occurrences: OccurrenceDraft[],
  ): SessionPresence[] | null {
    if (this.validateDraft(draft)) return null;
    for (const occurrence of occurrences) {
      if (this.validateOccurrence(occurrence)) return null;
    }
    const creees: SessionPresence[] = [];
    let nextId = Math.max(0, ...this.sessions().map((item) => item.id)) + 1;
    const codesUtilises = new Set(this.sessions().map((item) => item.code));
    occurrences.forEach((occurrence, index) => {
      let code: string;
      if (index === 0 && draft.code?.trim() && !codesUtilises.has(draft.code.trim())) {
        code = draft.code.trim();
      } else {
        do {
          code = String(Math.floor(10000 + Math.random() * 90000));
        } while (codesUtilises.has(code));
      }
      codesUtilises.add(code);
      creees.push({
        id: nextId++,
        type: draft.type,
        anneePromoId: draft.anneePromoId,
        cours: this.coursEffectif(draft),
        statut: 'scheduled',
        code,
        ...occurrence,
      });
    });
    this.sessions.update((sessions) => [...sessions, ...creees]);
    return creees;
  }

  validateOccurrence(occurrence: OccurrenceDraft): string | null {
    if (!occurrence.date) return 'La date de chaque occurrence est requise.';
    if (!occurrence.heureDebut || !occurrence.heureFin) return 'Les heures sont requises.';
    if (occurrence.heureFin <= occurrence.heureDebut)
      return "L'heure de fin doit être après l'heure de début.";
    return null;
  }

  validateCode(code: string, excludeSessionId?: number): string | null {
    const saisi = code.trim();
    if (!/^\d{5}$/.test(saisi)) return 'Le code doit contenir exactement 5 chiffres.';
    const doublon = this.sessions().some(
      (item) => item.code === saisi && item.id !== excludeSessionId,
    );
    if (doublon) return 'Ce code est déjà utilisé par une autre session.';
    return null;
  }

  updateSession(id: number, draft: SessionDraft): boolean {
    if (draft.code?.trim() && this.validateCode(draft.code, id)) return false;
    if (this.validateDraftSansCode(draft)) return false;
    if (!this.sessions().some((item) => item.id === id)) return false;
    this.sessions.update((sessions) =>
      sessions.map((item) =>
        item.id === id ? { ...item, ...draft, cours: this.coursEffectif(draft) } : item,
      ),
    );
    return true;
  }

  /** Le nom porté par la session : le cours choisi, ou « AECR » pour une présence campus. */
  private coursEffectif(draft: SessionDraft): string {
    return draft.type === 'aecr' ? 'AECR' : draft.cours.trim();
  }

  deleteSession(id: number): void {
    this.sessions.update((sessions) => sessions.filter((item) => item.id !== id));
    this.marquages.update((marquages) => marquages.filter((item) => item.sessionId !== id));
  }

  validateDraftSansCode(draft: SessionDraft): string | null {
    return this.validateDraft({ ...draft, code: undefined });
  }

  validateDraft(draft: SessionDraft): string | null {
    if (draft.type === 'normale') {
      if (!draft.cours.trim()) return 'Le nom du cours est requis.';
      if (!COURS_OPTIONS.includes(draft.cours.trim())) return 'Choisissez un cours dans la liste.';
    }
    if (!draft.anneePromoId) return 'La classe est requise.';
    if (!this.usersService.anneePromoOptions().some((o) => o.id === draft.anneePromoId))
      return 'Cette classe est inconnue.';
    if (!draft.date) return 'La date est requise.';
    if (!draft.heureDebut || !draft.heureFin) return 'Les heures sont requises.';
    if (draft.heureFin <= draft.heureDebut)
      return "L'heure de fin doit être après l'heure de début.";
    if (draft.code?.trim()) return this.validateCode(draft.code);
    return null;
  }

  /** Propose un code à 5 chiffres non utilisé (pré-remplissage du formulaire). */
  suggestCode(): string {
    return this.generateCode();
  }

  private generateCode(): string {
    const existants = new Set(this.sessions().map((item) => item.code));
    let code = '';
    do {
      code = String(Math.floor(10000 + Math.random() * 90000));
    } while (existants.has(code));
    return code;
  }

  // ---- Sessions : cycle de vie ----

  setSessionStatut(id: number, statut: SessionStatut): void {
    this.sessions.update((sessions) =>
      sessions.map((item) => (item.id === id ? { ...item, statut } : item)),
    );
  }

  // ---- Étudiants et marquages ----

  /** Étudiants de la classe ciblée par la session (année de la session). */
  studentsOfSession(session: SessionPresence): AdminUser[] {
    const annee = session.anneePromoId.slice(0, 9);
    return this.usersService
      .users()
      .filter((user) =>
        user.etudiant?.progressions.some(
          (progression) =>
            progression.annee === annee && progression.anneePromoId === session.anneePromoId,
        ),
      )
      .sort((a, b) => a.nom.localeCompare(b.nom) || a.prenom.localeCompare(b.prenom));
  }

  marquageOf(sessionId: number, etudiantId: number): MarquagePresence | undefined {
    return this.marquages().find(
      (item) => item.sessionId === sessionId && item.etudiantId === etudiantId,
    );
  }

  /**
   * Marque la présence d'un étudiant ; statut null = effacer (non marqué).
   * L'heure de marquage est l'heure actuelle au format hh:mm.
   */
  markAs(sessionId: number, etudiantId: number, statut: PresenceStatut | null): void {
    this.marquages.update((marquages) => {
      const rest = marquages.filter(
        (item) => !(item.sessionId === sessionId && item.etudiantId === etudiantId),
      );
      if (!statut) return rest;
      const now = new Date();
      const markedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      return [...rest, { sessionId, etudiantId, statut, markedAt }];
    });
  }

  /** Présents (Present + Late) / total d'étudiants de la classe. */
  attendanceCount(session: SessionPresence): { presents: number; total: number } {
    const total = this.studentsOfSession(session).length;
    const presents = this.marquages().filter(
      (item) =>
        item.sessionId === session.id && (item.statut === 'Present' || item.statut === 'Late'),
    ).length;
    return { presents, total };
  }

  /**
   * Registre complet : une ligne par étudiant concerné et par session.
   * Les étudiants non marqués apparaissent avec statut null.
   */
  buildRegister(): PresenceRow[] {
    const rows: PresenceRow[] = [];
    for (const session of this.sessions()) {
      for (const student of this.studentsOfSession(session)) {
        const marquage = this.marquageOf(session.id, student.id);
        rows.push({
          session,
          etudiantId: student.id,
          etudiantNom: student.nom,
          etudiantPrenom: student.prenom,
          statut: marquage?.statut ?? null,
          markedAt: marquage?.markedAt ?? null,
        });
      }
    }
    return rows.sort(
      (a, b) =>
        b.session.date.localeCompare(a.session.date) ||
        a.etudiantNom.localeCompare(b.etudiantNom) ||
        b.session.heureDebut.localeCompare(a.session.heureDebut),
    );
  }
}
