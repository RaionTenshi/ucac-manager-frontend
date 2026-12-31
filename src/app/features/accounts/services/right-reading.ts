import { Grant, Scope, SCOPES } from '@core/auth/models/grant';
import { RIGHT_DOMAINS, RightDomain } from '../models/right-texts';
import { Right, Role } from '../models/role';

/**
 * - `useful` : le droit sert à quelque chose ;
 * - `unused` : aucune action de l'app ne le demande ;
 * - `wrongScope` : il sert, mais pas avec cette portée.
 */
export type GrantUse = 'useful' | 'unused' | 'wrongScope';

export function useOf(grant: Grant, rights: readonly Right[]): GrantUse {
  const right = rights.find((one) => one.code === grant.permission);
  if (!right?.used) {
    return 'unused';
  }
  return right.scopes.includes(grant.scope) ? 'useful' : 'wrongScope';
}

/** Un rôle vide, ou qui n'a que des droits qui ne servent à rien. */
export function isWithoutEffect(role: Role, rights: readonly Right[]): boolean {
  return !role.allRights && !role.grants.some((grant) => useOf(grant, rights) === 'useful');
}

/** La portée la plus large d'un rôle, ou `null` s'il est vide. `SCOPES` va de la plus petite à la plus grande. */
export function widestScopeOf(role: Role): Scope | null {
  return role.allRights
    ? 'SCHOOL'
    : ([...SCOPES].reverse().find((scope) => role.grants.some((grant) => grant.scope === scope)) ??
        null);
}

export interface DomainGroup<T> {
  readonly domain: RightDomain;
  readonly items: readonly T[];
}

const OTHER_KEY = 'accounts.domains.other';

/** Range par domaine. Un domaine que l'app ne connaît pas va à la fin, sans rien perdre. */
export function groupByDomain<T>(
  items: readonly T[],
  codeOf: (item: T) => string,
): readonly DomainGroup<T>[] {
  const prefixOf = (item: T) => codeOf(item).split('.')[0] ?? '';
  const known = RIGHT_DOMAINS.map((domain) => ({
    domain,
    items: items.filter((item) => prefixOf(item) === domain.prefix),
  }));
  const others = items.filter(
    (item) => !RIGHT_DOMAINS.some((domain) => domain.prefix === prefixOf(item)),
  );
  return [
    ...known,
    { domain: { prefix: 'OTHER', key: OTHER_KEY, icon: 'lock' } as const, items: others },
  ].filter((group) => group.items.length > 0);
}
