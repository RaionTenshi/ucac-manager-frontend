import { IconName } from '../../atoms/icon/icon-names';

export interface NavigationLink {
  /** Texte affiché, déjà traduit. */
  readonly label: string;
  readonly link: string;
  /** Actif seulement à cette adresse, et pas aux adresses qui commencent pareil. */
  readonly exact: boolean;
}

export interface NavigationItem extends NavigationLink {
  readonly icon: IconName;
  /** Avec des sous-pages, l'entrée s'ouvre et se ferme au lieu de mener à une page. */
  readonly children: readonly NavigationLink[];
}
