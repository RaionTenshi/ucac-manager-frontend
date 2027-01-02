/** Une personne sur le mur. Les textes arrivent déjà traduits. */
export interface WallPerson {
  readonly id: number;
  readonly name: string;
  /** Sa case est allumée. */
  readonly lit: boolean;
  /** Ce que veut dire sa case : « Signé à 08:04 ». */
  readonly state: string;
  /** Un changement est en route vers le serveur. */
  readonly busy: boolean;
}
