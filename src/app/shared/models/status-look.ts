import { IconName } from '@shared/ui/atoms/icon/icon-names';
import { StatusTone } from '@shared/ui/atoms/status-chip/status-chip';

/** Un état : son texte, sa couleur et son dessin, toujours les trois ensemble. */
export interface StatusLook {
  /** Clé du texte. */
  readonly key: string;
  readonly tone: StatusTone;
  readonly icon: IconName;
}
