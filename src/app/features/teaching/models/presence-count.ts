/** Combien d'étudiants étaient là, pour une séance dont les statuts sont enregistrés. */
export interface PresenceCount {
  readonly sessionId: number;
  readonly expected: number;
  /** À l'heure ou en retard : un retard compte comme une présence. */
  readonly attended: number;
  readonly late: number;
}
