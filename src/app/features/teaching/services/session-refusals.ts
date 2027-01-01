import { schoolClockOf } from '@core/calendar/services/school-time';
import { ApiFailure, TimeConflict } from '@core/http/models/api-failure';

/** Pourquoi une séance d'un envoi est refusée. Les deux peuvent manquer : le message suffit alors. */
export interface SessionRefusal {
  readonly overlap: TimeConflict | null;
  /** Un intervenant sans contrat ce jour-là. */
  readonly person: string | null;
}

const PLACE = /^sessions\[(\d+)\]$/;
/** Le serveur écrit « null null » quand le nom manque dans la base. */
const MISSING_NAME = /^(null\s*)+$/;

/**
 * Range un refus par séance, dans l'ordre de l'envoi. Sans numéro, c'est la seule séance de l'envoi.
 */
export function refusalsBySession(
  failure: ApiFailure | null,
): ReadonlyMap<number, readonly SessionRefusal[]> {
  const refusals = new Map<number, readonly SessionRefusal[]>();
  for (const { field, message, overlap } of failure?.details ?? []) {
    const place = Number(PLACE.exec(field ?? '')?.[1] ?? 0);
    const refusal = {
      overlap: overlap ? { ...overlap, who: knownName(overlap.who) } : null,
      person: failure?.code === 'HOST_WITHOUT_CONTRACT' ? knownName(message) : null,
    };
    refusals.set(place, [...(refusals.get(place) ?? []), refusal]);
  }
  return refusals;
}

/** Vide si le nom manque : la page écrit alors « Nom à compléter ». */
export function knownName(name: string): string {
  return MISSING_NAME.test(name.trim()) ? '' : name.trim();
}

/** Les jours des séances à venir, quand elles empêchent de supprimer une activité. */
export function daysInTheWay(failure: ApiFailure | null): readonly string[] {
  return failure?.code === 'ACTIVITY_HAS_SESSIONS_TO_COME'
    ? failure.details
        .filter((one) => !Number.isNaN(Date.parse(one.message)))
        .map((one) => schoolClockOf(one.message).day)
    : [];
}
