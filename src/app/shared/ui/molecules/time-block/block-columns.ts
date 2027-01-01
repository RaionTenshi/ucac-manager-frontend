import { TimeBlock } from '@shared/models/time-block';

const HOUR_MINUTES = 60;
/** Une journée d'école. La grille s'agrandit si un bloc commence plus tôt ou finit plus tard. */
const USUAL_HOURS = { from: 7, to: 18 };

export interface HourRange {
  readonly from: number;
  readonly to: number;
}

/** Un bloc, et sa place à côté de ceux qui ont lieu en même temps. */
export interface PlacedBlock {
  readonly block: TimeBlock;
  /** 0 pour le premier. */
  readonly column: number;
  readonly columns: number;
}

/** Les heures entières à dessiner. */
export function hoursAround(blocks: readonly TimeBlock[]): HourRange {
  return {
    from: Math.min(USUAL_HOURS.from, ...blocks.map((one) => Math.floor(one.start / HOUR_MINUTES))),
    to: Math.max(USUAL_HOURS.to, ...blocks.map((one) => Math.ceil(one.end / HOUR_MINUTES))),
  };
}

/** Où tombe une minute dans ces heures, de 0 à 100. */
export function percentOf(minute: number, { from, to }: HourRange): number {
  return ((minute - from * HOUR_MINUTES) / ((to - from) * HOUR_MINUTES)) * 100;
}

/** Les heures à écrire au bord de la grille : 7, 8, 9... */
export function hourMarks({ from, to }: HourRange): readonly number[] {
  return Array.from({ length: to - from }, (_one, index) => from + index);
}

/**
 * Pose côte à côte les blocs d'un même jour qui se touchent dans le temps. Chaque bloc prend la
 * première colonne libre. Un groupe de blocs qui se suivent sans trou partage le même nombre de
 * colonnes, pour que rien ne se cache.
 */
export function inColumns(blocks: readonly TimeBlock[]): readonly PlacedBlock[] {
  const sorted = [...blocks].sort((a, b) => a.start - b.start || b.end - a.end || a.id - b.id);
  const placed: PlacedBlock[] = [];
  let cluster: { readonly block: TimeBlock; readonly column: number }[] = [];
  /** L'heure de fin de chaque colonne du groupe en cours. */
  let ends: number[] = [];
  const closeCluster = () => {
    placed.push(...cluster.map((one) => ({ ...one, columns: ends.length })));
    [cluster, ends] = [[], []];
  };
  for (const block of sorted) {
    if (ends.every((end) => end <= block.start)) {
      closeCluster();
    }
    const free = ends.findIndex((end) => end <= block.start);
    const column = free === -1 ? ends.length : free;
    ends[column] = block.end;
    cluster.push({ block, column });
  }
  closeCluster();
  return placed;
}
