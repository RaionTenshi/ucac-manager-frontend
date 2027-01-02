import { HeatLevel } from '../../atoms/heat-legend/heat-level';
import { IconName } from '../../atoms/icon/icon-names';

export interface HeatDay {
  /** « 2026-11-12 » */
  readonly day: string;
  /** « 12 » */
  readonly number: string;
  readonly level: HeatLevel;
  /** Faux pour un jour sans rien : on ne peut pas le choisir. */
  readonly filled: boolean;
  /** Ce que la couleur ne dit pas, comme une absence. */
  readonly mark: IconName | null;
  /** Le jour et ce qu'il contient, en mots, pour un lecteur d'écran. */
  readonly description: string;
}

export interface HeatMonth {
  /** « 2026-11 » */
  readonly id: string;
  readonly label: string;
  /** Du lundi au dimanche. `null` : un jour d'un autre mois. */
  readonly weeks: readonly (readonly (HeatDay | null)[])[];
}
