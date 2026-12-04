export type SessionStatut = 'scheduled' | 'open' | 'closed';

export type SessionType = 'normale' | 'aecr';

export interface SessionPresence {
  id: number;
  type: SessionType;
  anneePromoId: string;
  cours: string;
  date: string; // yyyy-mm-dd
  heureDebut: string; // hh:mm
  heureFin: string; // hh:mm
  statut: SessionStatut;
  code: string;
}

export type PresenceStatut = 'Present' | 'Late' | 'Absent';

export interface MarquagePresence {
  sessionId: number;
  etudiantId: number;
  statut: PresenceStatut;
  markedAt: string; // hh:mm
}

/** Une ligne du registre : un étudiant concerné par une session. */
export interface PresenceRow {
  session: SessionPresence;
  etudiantId: number;
  etudiantNom: string;
  etudiantPrenom: string;
  statut: PresenceStatut | null; // null = non marqué
  markedAt: string | null;
}

export interface SessionDraft {
  type: SessionType;
  cours: string;
  anneePromoId: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  code?: string;
}

export interface OccurrenceDraft {
  date: string;
  heureDebut: string;
  heureFin: string;
}
