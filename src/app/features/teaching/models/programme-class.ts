import { AcademicYearState } from '@core/academic-years/models/academic-year';
import { AccessTarget } from '@core/auth/models/grant';

/** Une classe pendant une année : c'est elle qui a un programme. */
export interface ProgrammeClass {
  readonly placementId: number;
  readonly yearId: number;
  readonly yearName: string;
  readonly yearState: AcademicYearState;
  readonly className: string;
  readonly promotionName: string;
  /** Sa place dans le parcours : 1 pour la première classe. */
  readonly level: number;
  readonly hasSpecialties: boolean;
  /** Pour savoir si un droit limité va jusqu'à elle. */
  readonly target: AccessTarget;
}
