import { addDays } from '@core/calendar/services/calendar-day';
import { toSchoolMoment } from '@core/calendar/services/school-time';
import { PresenceMode } from '@core/sessions/models/presence-mode';
import { SessionDraft, SignatureDraft } from '../models/session-draft';

const DAYS_A_WEEK = 7;
const HOUR_MS = 3_600_000;
const HOUR_DECIMALS = 100;

/** Une signature, telle qu'on la saisit. */
export interface SignatureValues {
  readonly hours: number | null;
  readonly from: string;
  readonly to: string;
}

/** Ce que toutes les séances d'un envoi ont en commun. */
export interface SessionValues {
  readonly startTime: string;
  readonly endTime: string;
  readonly description: string;
  readonly hostIds: readonly number[];
  readonly buildingId: number | null;
  /** Vide : une seule signature vaut toute la séance. */
  readonly signatures: readonly SignatureValues[];
}

/** Le même jour de la semaine, de `first` à `until` compris. */
export function weeklyDays(first: string, until: string): readonly string[] {
  const days: string[] = [];
  if (first && until) {
    for (let day = first; day <= until; day = addDays(day, DAYS_A_WEEK)) {
      days.push(day);
    }
  }
  return days;
}

/** « 08:00 » à « 09:30 » : 1,5. Le serveur compte aussi avec deux chiffres après la virgule. */
export function hoursBetween(from: string, to: string): number {
  const [start, end] = [from, to].map((time) => Date.parse(`1970-01-01T${time}:00Z`));
  const hours = ((end ?? NaN) - (start ?? NaN)) / HOUR_MS;
  return Number.isNaN(hours) ? 0 : Math.round(hours * HOUR_DECIMALS) / HOUR_DECIMALS;
}

/** Les heures des signatures doivent faire la durée de la séance (PRS-01, A10). */
export function hoursOf(signatures: readonly SignatureValues[]): number {
  const total = signatures.reduce((sum, one) => sum + (one.hours ?? 0), 0);
  return Math.round(total * HOUR_DECIMALS) / HOUR_DECIMALS;
}

export function toSessionDraft(
  day: string,
  values: SessionValues,
  mode: PresenceMode,
): SessionDraft {
  return {
    start: toSchoolMoment(day, values.startTime),
    end: toSchoolMoment(day, values.endTime),
    description: values.description.trim() || null,
    hostIds: values.hostIds,
    buildingId: mode === 'SELF_SIGNED' ? values.buildingId : null,
    signatures: signaturesOf(day, values, mode),
  };
}

function signaturesOf(
  day: string,
  { signatures, startTime, endTime }: SessionValues,
  mode: PresenceMode,
): readonly SignatureDraft[] {
  switch (mode) {
    case 'NONE':
      return [];
    case 'TEACHER':
      return signatures.map((one) => ({
        hours: one.hours ?? 0,
        plannedStart: null,
        plannedEnd: null,
      }));
    case 'SELF_SIGNED': {
      const whole = { hours: hoursBetween(startTime, endTime), from: startTime, to: endTime };
      return (signatures.length > 0 ? signatures : [whole]).map((one) => ({
        hours: one.hours ?? 0,
        plannedStart: toSchoolMoment(day, one.from),
        plannedEnd: toSchoolMoment(day, one.to),
      }));
    }
  }
}
