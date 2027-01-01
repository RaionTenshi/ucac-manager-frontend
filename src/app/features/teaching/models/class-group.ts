import { PersonName } from '@shared/models/person-name';
import { PrositGroup } from './prosit-group';

export interface GroupMember extends PersonName {
  readonly personId: number;
}

/** Une UE pour laquelle un groupe travaille. */
export interface GroupUnit {
  readonly id: number;
  readonly number: string;
}

/** Un groupe de Prosit avec ses membres (PRG-16). */
export interface ClassGroup extends PrositGroup {
  readonly members: readonly GroupMember[];
  /** Vide : le groupe vaut pour toute l'année. */
  readonly units: readonly GroupUnit[];
}

export interface GroupValues {
  readonly name: string;
  readonly unitIds: readonly number[];
}

/** La liste complète des membres d'un groupe : qui n'y est pas quitte le groupe. */
export interface GroupMembers {
  readonly groupId: number;
  readonly studentIds: readonly number[];
}
