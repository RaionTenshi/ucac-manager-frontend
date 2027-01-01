import { TimeBlock } from '@shared/models/time-block';

/** En dessous, c'est une pause entre deux salles, pas du temps libre. */
const SHORTEST_FREE = 30;

export type DayEntry =
  | { readonly kind: 'block'; readonly id: string; readonly block: TimeBlock }
  | { readonly kind: 'free'; readonly id: string; readonly minutes: number }
  /** La ligne de l'heure actuelle. */
  | { readonly kind: 'now'; readonly id: string };

/**
 * La journée de haut en bas : les blocs, le temps libre entre eux, et l'heure actuelle. Un bloc
 * annulé n'occupe personne : il ne coupe pas le temps libre.
 */
export function dayEntriesOf(
  blocks: readonly TimeBlock[],
  nowMinute: number | null,
): readonly DayEntry[] {
  const sorted = [...blocks].sort((a, b) => a.start - b.start || a.end - b.end || a.id - b.id);
  const entries: DayEntry[] = [];
  let busyUntil: number | null = null;
  let nowShown = nowMinute === null;
  for (const block of sorted) {
    const occupies = block.phase !== 'cancelled' && block.phase !== 'missed';
    const gap: number = busyUntil === null ? 0 : block.start - busyUntil;
    if (occupies && gap >= SHORTEST_FREE) {
      entries.push({ kind: 'free', id: `free-${block.id}`, minutes: gap });
    }
    if (!nowShown && nowMinute !== null && nowMinute < block.start) {
      entries.push({ kind: 'now', id: 'now' });
      nowShown = true;
    }
    entries.push({ kind: 'block', id: `block-${block.id}`, block });
    // Pendant un bloc, c'est lui qui montre l'heure : il est marqué « En cours ».
    nowShown ||= nowMinute !== null && occupies && nowMinute < block.end;
    if (occupies) {
      busyUntil = Math.max(busyUntil ?? 0, block.end);
    }
  }
  return nowShown || entries.length === 0 ? entries : [...entries, { kind: 'now', id: 'now' }];
}
