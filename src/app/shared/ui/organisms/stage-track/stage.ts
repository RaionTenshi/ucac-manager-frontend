import { IconName } from '../../atoms/icon/icon-names';
import { StatusTone } from '../../atoms/status-chip/status-chip';

/** Une étape de la frise. Tous les textes arrivent déjà traduits. */
export interface Stage {
  readonly id: number;
  readonly label: string;
  /** L'état de l'étape : un mot, une couleur et un dessin. */
  readonly state: string;
  readonly tone: StatusTone;
  readonly icon: IconName;
}
