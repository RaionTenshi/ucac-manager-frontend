import { Grant, Scope } from '@core/auth/models/grant';

export interface Role {
  readonly id: number;
  /** Écrit par l'école, en français seulement : montré tel quel dans les deux langues. */
  readonly name: string;
  /** Le rôle Administrateur : il a toujours tous les droits. */
  readonly allRights: boolean;
  readonly staffOnly: boolean;
  readonly deleted: boolean;
  /** Un droit n'y est qu'une fois : il ne peut pas viser deux promotions. */
  readonly grants: readonly Grant[];
}

export interface RoleValues {
  readonly name: string;
  readonly staffOnly: boolean;
}

/** Un droit de la liste fixe du backend. */
export interface Right {
  readonly code: string;
  /** En français seulement. Sert si l'app ne connaît pas ce droit. */
  readonly description: string;
  /** Les portées avec lesquelles il sert à quelque chose. Le serveur refuse les autres. */
  readonly scopes: readonly Scope[];
  /** Faux si aucune action de l'app ne le demande. */
  readonly used: boolean;
}
