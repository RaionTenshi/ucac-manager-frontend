import { TimeBlock } from '@shared/models/time-block';
import { PresenceRecord } from '../models/presence-record';
import { PRESENCE_STATUS_LOOKS } from '../models/presence-status';

/** Sur une séance passée, le statut de l'étudiant remplace « Tenue ». Les autres ne changent pas. */
export function withStatuses(
  blocks: readonly TimeBlock[],
  records: readonly Pick<PresenceRecord, 'sessionId' | 'status'>[],
  textOf: (key: string) => string,
): readonly TimeBlock[] {
  const statuses = new Map(records.map((one) => [one.sessionId, one.status]));
  return blocks.map((block) => {
    const status = statuses.get(block.id);
    if (block.phase !== 'past' || !status) {
      return block;
    }
    const { key, tone, icon } = PRESENCE_STATUS_LOOKS[status];
    return { ...block, phaseText: textOf(key), phaseTone: tone, phaseIcon: icon };
  });
}
