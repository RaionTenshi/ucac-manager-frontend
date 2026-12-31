import { IconName } from '../../atoms/icon/icon-names';

/** Une grille : des éléments en colonnes, des critères en lignes. Les textes sont déjà traduits. */
export interface Comparison {
  readonly columns: readonly { readonly id: number; readonly label: string }[];
  readonly groups: readonly ComparisonGroup[];
}

export interface ComparisonGroup {
  readonly label: string;
  readonly rows: readonly ComparisonRow[];
}

export interface ComparisonRow {
  readonly id: string;
  readonly label: string;
  /** Une case par colonne, dans le même ordre. `null` : rien. */
  readonly cells: readonly (ComparisonCell | null)[];
}

export interface ComparisonCell {
  readonly icon: IconName;
  readonly label: string;
}
