export interface SignatureDraft {
  readonly hours: number;
  /** Seulement quand l'étudiant signe seul. */
  readonly plannedStart: string | null;
  readonly plannedEnd: string | null;
}

/** Une séance à planifier ou à changer, dans la forme de l'API. */
export interface SessionDraft {
  readonly start: string;
  readonly end: string;
  readonly description: string | null;
  readonly hostIds: readonly number[];
  readonly buildingId: number | null;
  /** Vide : une seule signature vaut toute la séance (PRS-01). */
  readonly signatures: readonly SignatureDraft[];
}
