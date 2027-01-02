/** Une signature que l'étudiant peut faire maintenant. */
export interface SignatureToSign {
  readonly id: number;
  readonly sessionId: number;
  readonly activityName: string;
  readonly number: number;
  readonly closesAt: string;
  /** Vrai quand l'étudiant signe seul, près du bâtiment (PRS-02). */
  readonly positionRequired: boolean;
  readonly signed: boolean;
}
