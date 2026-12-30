import { FamilyLink, PARENT_KINDS, ParentKind } from '../models/family';

/** Un étudiant a un père et une mère au plus (USR-12). Les tuteurs peuvent être plusieurs. */
export function availableKinds(
  parents: readonly FamilyLink[],
  /** Le parent qu'on corrige : sa propre place reste libre pour lui. */
  correctedId: number | null = null,
): readonly ParentKind[] {
  const taken = parents
    .filter((one) => one.active && one.personId !== correctedId)
    .map((one) => one.kind);
  return PARENT_KINDS.filter((kind) => kind === 'GUARDIAN' || !taken.includes(kind));
}

/** Ceux qui peuvent devenir contact principal quand ce parent s'en va. */
export function replacementsFor(
  leaving: FamilyLink,
  parents: readonly FamilyLink[],
): readonly FamilyLink[] {
  return leaving.mainContact
    ? parents.filter((one) => one.active && one.personId !== leaving.personId)
    : [];
}

/** Le contact principal d'abord, les liens terminés à la fin. */
export function familyOrder(links: readonly FamilyLink[]): readonly FamilyLink[] {
  const rank = (one: FamilyLink) => (one.active ? (one.mainContact ? 0 : 1) : 2);
  return [...links].sort((a, b) => rank(a) - rank(b));
}
