export interface FlowBranch<T extends string> {
  readonly value: T;
  /** Texte affiché, déjà traduit. */
  readonly label: string;
  readonly count: number;
  /** Le nombre, écrit dans la langue affichée. */
  readonly countText: string;
}
