import { PersonName } from '@shared/models/person-name';

export const YEAR_RESULTS = ['ENROLLED', 'PROMOTED', 'REPEATING', 'GRADUATED', 'LEFT'] as const;
/** Ce que devient un étudiant à la fin d'une année. `ENROLLED` : l'année n'est pas décidée. */
export type YearResult = (typeof YEAR_RESULTS)[number];

/** Un départ en cours d'année, et le retour s'il y en a eu un. */
export interface Departure {
  readonly date: string;
  /** `null` quand le lecteur n'a pas à le connaître. */
  readonly reason: string | null;
  readonly returnDate: string | null;
  readonly returnReason: string | null;
}

/** Le parcours individuel de formation (PFI). Il donne la dominante. */
export interface TrainingPath {
  readonly id: number;
  readonly name: string;
  readonly specialtyId: number;
  readonly specialtyName: string;
}

/** Une année d'un étudiant : sa classe, sa promotion, son site et son résultat. */
export interface Progression extends PersonName {
  readonly id: number;
  readonly personId: number;
  readonly matricule: string | null;
  readonly yearId: number;
  readonly yearStart: string;
  readonly yearEnd: string;
  /** Le numéro de la classe pour cette année : celui de son programme et de ses groupes. */
  readonly placementId: number;
  readonly className: string;
  /** La place de la classe dans le parcours : 1 pour la première. */
  readonly level: number;
  /** Vrai si un étudiant de cette classe choisit un PFI. */
  readonly hasSpecialties: boolean;
  readonly departmentId: number;
  readonly promotionId: number;
  readonly promotionName: string;
  readonly siteId: number;
  readonly siteName: string;
  readonly result: YearResult;
  /** Des notes sont arrivées après la décision (YEA-09). Toujours faux pour une famille. */
  readonly toConfirm: boolean;
  readonly trainingPath: TrainingPath | null;
  /** Du plus récent au plus ancien. */
  readonly departures: readonly Departure[];
}
