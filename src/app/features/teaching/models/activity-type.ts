import { PresenceMode } from '@core/sessions/models/presence-mode';

/** Ce qu'un type demande. Ne change plus dès qu'une activité l'utilise (PRG-05). */
export interface ActivityBehaviour {
  readonly withModule: boolean;
  readonly inGroups: boolean;
  readonly withCompany: boolean;
  readonly withCost: boolean;
  /** Ses séances attendent un budget accordé. N'a de sens qu'avec un coût. */
  readonly grantedBudgetRequired: boolean;
  readonly presenceMode: PresenceMode;
}

export interface ActivityType {
  readonly id: number;
  readonly name: string;
  readonly behaviour: ActivityBehaviour;
  /** Le type des soutenances : il ne se supprime pas et son comportement ne change pas. */
  readonly defence: boolean;
}

export type ActivityTypeValues = Pick<ActivityType, 'name' | 'behaviour'>;
