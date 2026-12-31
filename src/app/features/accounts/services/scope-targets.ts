import { computed } from '@angular/core';
import { Grant } from '@core/auth/models/grant';
import { valueOf } from '@core/http/services/resource-reading';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { TargetScope, targetScopeOf } from '../models/scope-looks';

export interface ScopeTarget {
  readonly id: number;
  readonly name: string;
}

/** `null` tant qu'une liste n'est pas lue, ou sans le droit de la lire. */
export type TargetLists = Readonly<Record<TargetScope, readonly ScopeTarget[] | null>>;

/** Les promotions, départements et sites qu'une portée peut viser. À créer dans un champ de la page. */
export class ScopeTargets {
  private readonly departments;
  private readonly sites;
  private readonly promotions;

  readonly lists = computed<TargetLists>(() => ({
    PROMOTION: this.promotions.items(),
    DEPARTMENT: valueOf(this.departments)?.items ?? null,
    SITE: valueOf(this.sites)?.items ?? null,
  }));

  constructor(structure: SchoolStructure, needed: () => boolean) {
    this.departments = structure.departmentsResource(needed);
    this.sites = structure.sitesResource(needed);
    this.promotions = structure.everyPromotion(needed);
  }
}

/** « X2028 ». `null` sans cible, ou si elle est supprimée ou illisible. */
export function targetNameOf(grant: Omit<Grant, 'permission'>, lists: TargetLists): string | null {
  const scope = targetScopeOf(grant.scope);
  if (scope === null || grant.targetId === null) {
    return null;
  }
  return lists[scope]?.find((one) => one.id === grant.targetId)?.name ?? null;
}
