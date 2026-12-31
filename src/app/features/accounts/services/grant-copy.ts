import { Grant } from '@core/auth/models/grant';
import { Right, Role } from '../models/role';
import { useOf } from './right-reading';

export interface GrantCopy {
  readonly grants: readonly Grant[];
  /** Les droits que le serveur refuserait, par code. */
  readonly leftAside: readonly string[];
}

/** Faut-il demander une promotion avant de reprendre les droits de ce rôle ? */
export function aimsAtPromotion(role: Role): boolean {
  return role.grants.some((grant) => grant.scope === 'PROMOTION');
}

/**
 * Les droits d'un autre rôle, prêts à être repris. Tout ce qui visait une promotion vise maintenant
 * celle qu'on a choisie : les droits de « Pilote X2028 » servent ainsi à « Pilote X2029 ».
 */
export function copyGrants(
  role: Role,
  promotionId: number | null,
  rights: readonly Right[],
  mayGive: (grant: Grant) => boolean,
): GrantCopy {
  const wanted = role.grants.map((grant) =>
    grant.scope === 'PROMOTION' && promotionId !== null
      ? { ...grant, targetId: promotionId }
      : grant,
  );
  const accepted = (grant: Grant) => useOf(grant, rights) === 'useful' && mayGive(grant);
  return {
    grants: wanted.filter(accepted),
    leftAside: wanted.filter((grant) => !accepted(grant)).map((grant) => grant.permission),
  };
}
