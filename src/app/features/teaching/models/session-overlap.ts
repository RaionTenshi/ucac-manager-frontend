import { TimeConflict } from '@core/http/models/api-failure';

/** Deux séances en même temps, apparues après la planification : une spécialité choisie plus tard. */
export interface SessionOverlap extends TimeConflict {
  readonly sessionId: number;
}
