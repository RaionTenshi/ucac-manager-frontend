import { ActivityType } from './activity-type';

/** Un numéro et un nom : un site, un groupe, une entreprise. */
export interface Named {
  readonly id: number;
  readonly name: string;
}

/** Une classe qui participe, pour une année. */
export interface ActivityClass {
  readonly placementId: number;
  readonly className: string;
  readonly promotionId: number;
  readonly promotionName: string;
  readonly departmentId: number;
  readonly yearId: number;
}

/** Le module enseigné, tel qu'il est au programme d'une des classes. */
export interface TaughtModule {
  readonly lineId: number;
  readonly title: string;
  readonly titleEn: string | null;
  readonly unitNumber: string;
}

/** Ce qu'on organise pendant l'année pour une ou plusieurs classes (PRG-06). */
export interface Activity {
  readonly id: number;
  readonly name: string;
  readonly type: ActivityType;
  readonly site: Named;
  readonly classes: readonly ActivityClass[];
  /** Vide : toute la classe participe. */
  readonly groups: readonly Named[];
  readonly companies: readonly Named[];
  readonly module: TaughtModule | null;
  /** Le total annoncé pour l'année. `null` : aucun total prévu. */
  readonly plannedHours: number | null;
  readonly deleted: boolean;
}

export interface ActivityValues {
  readonly name: string;
  readonly typeId: number;
  readonly siteId: number;
  readonly placementIds: readonly number[];
  readonly programmeLineId: number | null;
  readonly groupIds: readonly number[];
  readonly companyIds: readonly number[];
  readonly plannedHours: number | null;
}
