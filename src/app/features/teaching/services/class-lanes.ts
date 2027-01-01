import { TimeBlock } from '@shared/models/time-block';
import { Lane } from '@shared/ui/organisms/lane-view/lane-view';
import { Session } from '@core/sessions/models/session';

/**
 * Un couloir par classe, même sans séance : voir qu'elle est libre est le but. Une séance de deux
 * classes est dans les deux couloirs.
 */
export function classLanes(
  classNames: readonly string[],
  sessions: readonly Session[],
  blocks: readonly TimeBlock[],
): readonly Lane[] {
  const namesOf = (block: TimeBlock) =>
    sessions.find((one) => one.id === block.id)?.activity.classNames ?? [];
  // Une classe supprimée depuis peut encore avoir des séances.
  const everyName = new Set([...classNames, ...blocks.flatMap(namesOf)]);
  return [...everyName].map((name) => ({
    id: name,
    label: name,
    blocks: blocks.filter((one) => namesOf(one).includes(name)),
  }));
}
