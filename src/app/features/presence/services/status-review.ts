import { PresenceStatus } from '@core/presence/models/presence-status';
import { SheetStudent } from '../models/presence-sheet';
import { ChosenStatus, StatusChange } from '../models/status-change';

/** Les changements préparés, pas encore envoyés : un statut par étudiant. */
export type StatusDrafts = ReadonlyMap<number, ChosenStatus>;

/** Ce qui demande une vérification vient d'abord, les présents à la fin (PRS-06). */
const REVIEW_ORDER = ['ABSENT', 'LATE', 'JUSTIFIED', 'PRESENT'] as const;

export interface ReviewGroup {
  readonly status: PresenceStatus;
  readonly students: readonly SheetStudent[];
}

/** Le statut enregistré, sinon celui que le serveur propose d'après les signatures. */
export function shownStatusOf(student: SheetStudent): PresenceStatus | null {
  return student.status ?? student.suggested;
}

/**
 * Range par statut connu du serveur, sans compter les changements préparés : une ligne ne doit pas
 * sauter ailleurs pendant qu'on la touche. Sans aucun statut, un étudiant est à vérifier.
 */
export function reviewGroupsOf(students: readonly SheetStudent[]): readonly ReviewGroup[] {
  return REVIEW_ORDER.map((status) => ({
    status,
    students: students.filter((one) => (shownStatusOf(one) ?? 'ABSENT') === status),
  })).filter((group) => group.students.length > 0);
}

/** Revenir au statut du serveur annule le changement : on n'envoie que ce qui change vraiment. */
export function withDraft(
  drafts: StatusDrafts,
  student: SheetStudent,
  chosen: ChosenStatus,
): StatusDrafts {
  const next = new Map(drafts);
  if (shownStatusOf(student) === chosen) {
    next.delete(student.personId);
  } else {
    next.set(student.personId, chosen);
  }
  return next;
}

export function changesOf(drafts: StatusDrafts): readonly StatusChange[] {
  return [...drafts].map(([personId, status]) => ({ personId, status }));
}

export function signedCountOf(student: SheetStudent): number {
  return student.marks.filter((one) => one.present).length;
}

/** « En retard » compte les heures des signatures faites : sans signature, c'est zéro (PRS-09). */
export function isLateForNothing(student: SheetStudent, status: PresenceStatus | null): boolean {
  return status === 'LATE' && signedCountOf(student) === 0;
}
