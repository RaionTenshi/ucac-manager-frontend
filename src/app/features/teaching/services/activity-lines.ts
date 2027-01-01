import { Activity } from '../models/activity';
import { ActivityHours } from '../models/activity-hours';

/** Une activité dans la liste, avec ses heures si on peut les voir. */
export interface ActivityLine {
  readonly activity: Activity;
  readonly hours: ActivityHours | null;
  /** Les heures annoncées qui ne sont pas encore au calendrier. `null` : aucun total, ou inconnu. */
  readonly missing: number | null;
}

/**
 * Celles à qui il manque le plus d'heures d'abord (PRG-14). Celles sans total ferment la marche : on
 * ne peut pas dire qu'elles sont en retard.
 */
export function activityLines(
  activities: readonly Activity[],
  hours: ReadonlyMap<number, ActivityHours>,
): readonly ActivityLine[] {
  return activities
    .map((activity) => {
      const own = hours.get(activity.id) ?? null;
      const announced = own?.announced ?? null;
      const missing = own && announced !== null ? Math.max(0, announced - own.planned) : null;
      return { activity, hours: own, missing };
    })
    .sort(
      (a, b) =>
        (b.missing ?? -1) - (a.missing ?? -1) || a.activity.name.localeCompare(b.activity.name),
    );
}
