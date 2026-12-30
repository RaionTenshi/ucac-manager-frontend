export interface ChoiceOption<T extends string> {
  readonly value: T;
  /** Texte affiché, déjà traduit. */
  readonly label: string;
  /** Langue du texte, si elle n'est pas celle de la page : un lecteur d'écran le prononce alors bien. */
  readonly lang?: string;
}
