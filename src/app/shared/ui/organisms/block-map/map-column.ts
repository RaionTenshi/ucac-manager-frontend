import { IconName } from '../../atoms/icon/icon-names';

/** Une précision posée sur un bloc : un dessin et un mot. Tous les textes arrivent déjà traduits. */
export interface MapTag {
  readonly icon: IconName;
  readonly label: string;
  /** Demande l'attention de l'utilisateur. */
  readonly warning: boolean;
}

export interface MapBlock {
  readonly id: number;
  readonly title: string;
  /** Décide de la taille du bloc. `null` : inconnue. */
  readonly size: number | null;
  /** La taille en toutes lettres, ou ce qui manque pour la connaître. */
  readonly sizeText: string;
  readonly tags: readonly MapTag[];
  readonly items: readonly { readonly id: number; readonly label: string; readonly note: string }[];
}

export interface MapColumn {
  readonly id: number;
  readonly title: string;
  /** Le total de la colonne, déjà écrit. */
  readonly summary: string;
  readonly blocks: readonly MapBlock[];
}
