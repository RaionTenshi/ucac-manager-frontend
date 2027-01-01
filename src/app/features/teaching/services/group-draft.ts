import { ClassGroup, GroupMembers, GroupUnit } from '../models/class-group';

/** Qui sera dans chaque groupe. Rien n'est envoyé tant que l'utilisateur n'enregistre pas. */
export type GroupDraft = ReadonlyMap<number, readonly number[]>;

/** Des groupes faits pour la même chose : toute l'année, ou les mêmes UE. */
export interface GroupPurpose {
  readonly key: string;
  readonly units: readonly GroupUnit[];
}

const WHOLE_YEAR: GroupPurpose = { key: '', units: [] };

const keyOf = (units: readonly GroupUnit[]): string =>
  units
    .map((one) => one.id)
    .sort((a, b) => a - b)
    .join('-');

export function draftOf(groups: readonly ClassGroup[]): GroupDraft {
  return new Map(groups.map((one) => [one.id, one.members.map(({ personId }) => personId)]));
}

/** Les différents buts des groupes. « Toute l'année » est toujours proposé en premier. */
export function purposesOf(groups: readonly ClassGroup[]): readonly GroupPurpose[] {
  const purposes = new Map([[WHOLE_YEAR.key, WHOLE_YEAR]]);
  groups.forEach(({ units }) => purposes.set(keyOf(units), { key: keyOf(units), units }));
  return [...purposes.values()];
}

export function groupsFor(purpose: string, groups: readonly ClassGroup[]): readonly ClassGroup[] {
  return groups.filter((one) => keyOf(one.units) === purpose);
}

/**
 * Les groupes d'un autre but qui prennent quand même la place : « toute l'année » couvre toutes les
 * UE, et deux groupes peuvent avoir une UE en commun (PRG-17).
 */
export function rivalsOf(
  purpose: GroupPurpose,
  groups: readonly ClassGroup[],
): readonly ClassGroup[] {
  const ids = purpose.units.map((one) => one.id);
  return groups.filter(
    ({ units }) =>
      keyOf(units) !== purpose.key &&
      (ids.length === 0 || units.length === 0 || units.some((one) => ids.includes(one.id))),
  );
}

/** Déplace des étudiants vers un groupe. Ils quittent les autres groupes du même but. */
export function moveStudents(
  draft: GroupDraft,
  sameGoalIds: readonly number[],
  studentIds: readonly number[],
  /** `null` : sans groupe. */
  targetId: number | null,
): GroupDraft {
  return new Map(
    [...draft].map(([id, members]) => {
      if (id === targetId) {
        return [id, [...new Set([...members, ...studentIds])]];
      }
      return sameGoalIds.includes(id)
        ? [id, members.filter((one) => !studentIds.includes(one))]
        : [id, members];
    }),
  );
}

/** Seulement les groupes qui changent : c'est tout ce qu'on envoie. */
export function changesIn(
  draft: GroupDraft,
  groups: readonly ClassGroup[],
): readonly GroupMembers[] {
  const before = draftOf(groups);
  return [...draft]
    .filter(([id, members]) => !sameSet(members, before.get(id) ?? []))
    .map(([groupId, studentIds]) => ({ groupId, studentIds }));
}

/** Vrai si personne n'a touché aux groupes depuis la lecture. */
export function sameGroups(some: readonly ClassGroup[], others: readonly ClassGroup[]): boolean {
  const known = draftOf(others);
  return (
    some.length === others.length &&
    some.every((one) => {
      const members = known.get(one.id);
      return (
        members !== undefined &&
        sameSet(
          one.members.map(({ personId }) => personId),
          members,
        )
      );
    })
  );
}

function sameSet(some: readonly number[], others: readonly number[]): boolean {
  return some.length === others.length && some.every((one) => others.includes(one));
}
