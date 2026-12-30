export const SCOPES = [
  'OWN',
  'CHILDREN',
  'OWN_PROMOTION',
  'PROMOTION',
  'DEPARTMENT',
  'SITE',
  'SCHOOL',
] as const;

/** Jusqu'où va un droit : de ses propres données à toute l'école. */
export type Scope = (typeof SCOPES)[number];

export interface Grant {
  /** Le nom donné par l'API, par exemple « REFERENTIEL.VOIR ». */
  readonly permission: string;
  readonly scope: Scope;
  /** La promotion, le département ou le site concerné. `null` pour les autres portées. */
  readonly targetId: number | null;
}

/** L'élément sur lequel on veut agir. Pour une promotion, donner aussi son département. */
export interface AccessTarget {
  readonly promotionId?: number;
  readonly departmentId?: number;
  readonly siteId?: number;
}
