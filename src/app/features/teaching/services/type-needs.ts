import { PresenceMode } from '@core/sessions/models/presence-mode';
import { IconName } from '@shared/ui/atoms/icon/icon-names';
import { ActivityBehaviour } from '../models/activity-type';

export interface TypeNeed {
  readonly icon: IconName;
  /** Clé du texte. */
  readonly key: string;
}

export const PRESENCE_LOOKS: Readonly<Record<PresenceMode, TypeNeed>> = {
  NONE: { icon: 'minus', key: 'teaching.types.presence.none' },
  TEACHER: { icon: 'chalkboard-teacher', key: 'teaching.types.presence.teacher' },
  SELF_SIGNED: { icon: 'map-pin', key: 'teaching.types.presence.selfSigned' },
};

/** Ce qu'un type demande, du plus important au moins important. La présence est toujours dite. */
export function needsOf(behaviour: ActivityBehaviour): readonly TypeNeed[] {
  const needs: readonly (TypeNeed & { readonly asked: boolean })[] = [
    { asked: behaviour.withModule, icon: 'book-open', key: 'teaching.types.need.module' },
    { asked: behaviour.inGroups, icon: 'users-three', key: 'teaching.types.need.groups' },
    { asked: behaviour.withCompany, icon: 'building-office', key: 'teaching.types.need.company' },
    { asked: behaviour.withCost, icon: 'wallet', key: 'teaching.types.need.cost' },
    { asked: behaviour.grantedBudgetRequired, icon: 'lock', key: 'teaching.types.need.budget' },
  ];
  return [
    ...needs.filter((one) => one.asked).map(({ icon, key }) => ({ icon, key })),
    PRESENCE_LOOKS[behaviour.presenceMode],
  ];
}
