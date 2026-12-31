import { Scope } from '@core/auth/models/grant';
import { IconName } from '@shared/ui/atoms/icon/icon-names';

export interface ScopeLook {
  readonly key: string;
  readonly icon: IconName;
}

export const SCOPE_LOOKS: Readonly<Record<Scope, ScopeLook>> = {
  OWN: { key: 'accounts.scope.own', icon: 'user' },
  CHILDREN: { key: 'accounts.scope.children', icon: 'baby' },
  OWN_PROMOTION: { key: 'accounts.scope.ownPromotion', icon: 'users-three' },
  PROMOTION: { key: 'accounts.scope.promotion', icon: 'graduation-cap' },
  DEPARTMENT: { key: 'accounts.scope.department', icon: 'tree-structure' },
  SITE: { key: 'accounts.scope.site', icon: 'map-pin' },
  SCHOOL: { key: 'accounts.scope.school', icon: 'buildings' },
};

/** Les portées qui visent un élément précis, à choisir dans une liste. */
export const TARGET_SCOPES = ['PROMOTION', 'DEPARTMENT', 'SITE'] as const;
export type TargetScope = (typeof TARGET_SCOPES)[number];

export function targetScopeOf(scope: Scope | null): TargetScope | null {
  return TARGET_SCOPES.find((one) => one === scope) ?? null;
}

/** Avec le nom de la cible : « Promotion X2028 ». */
export const TARGET_KEYS: Readonly<Record<TargetScope, string>> = {
  PROMOTION: 'accounts.scopeTarget.promotion',
  DEPARTMENT: 'accounts.scopeTarget.department',
  SITE: 'accounts.scopeTarget.site',
};
