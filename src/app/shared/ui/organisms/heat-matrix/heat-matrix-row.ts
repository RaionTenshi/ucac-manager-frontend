import { HeatLevel } from '../../atoms/heat-legend/heat-level';

export interface MatrixCell {
  readonly level: HeatLevel;
  /** « 83 % », ou une lettre quand il n'y a pas de nombre. */
  readonly text: string;
  /** La même chose en entier, pour un lecteur d'écran. */
  readonly description: string;
}

export interface MatrixRow {
  readonly id: number;
  readonly label: string;
  /** Le résultat de toute la ligne, écrit à côté du nom. */
  readonly total: string;
  readonly link: string;
  /** Une case par colonne. `null` : rien d'enregistré. */
  readonly cells: readonly (MatrixCell | null)[];
}

export interface MatrixColumn {
  readonly id: string;
  readonly label: string;
}
