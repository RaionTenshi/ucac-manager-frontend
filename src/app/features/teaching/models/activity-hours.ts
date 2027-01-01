/** Les heures d'une activité (PRG-14). */
export interface ActivityHours {
  /** Le total annoncé, ou `null`. */
  readonly announced: number | null;
  /** Les heures des séances qui ne sont pas annulées. */
  readonly planned: number;
  readonly doneForStudents: number;
  /** Comptées une fois par intervenant : à deux, une séance de 2 h en vaut 4. */
  readonly doneForStaff: number;
}
