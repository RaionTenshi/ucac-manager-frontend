import { DayRange, monthsBetween, weeksOfMonth } from '@core/calendar/services/calendar-month';
import { PresenceRecord } from '@core/presence/models/presence-record';
import { HeatLevel, heatLevelOf } from '@shared/ui/atoms/heat-legend/heat-level';

export interface PresenceDay {
  readonly day: string;
  readonly level: HeatLevel;
  readonly records: readonly PresenceRecord[];
  readonly countedHours: number;
  readonly sessionHours: number;
  readonly absences: number;
}

/**
 * Chaque mois de l'année, avec ses jours. Plus un jour a d'heures comptées, plus il est foncé. Le
 * plus foncé est le meilleur jour de l'année : les mois se comparent donc entre eux.
 */
export function presenceMonths(
  records: readonly PresenceRecord[],
  { from, to }: DayRange,
): readonly {
  readonly month: string;
  readonly weeks: readonly (readonly (PresenceDay | null)[])[];
}[] {
  const byDay = new Map<string, PresenceRecord[]>();
  for (const record of records) {
    byDay.set(record.day, [...(byDay.get(record.day) ?? []), record]);
  }
  const countedOf = (day: string) => sum(byDay.get(day) ?? [], (one) => one.countedHours);
  const most = Math.max(0, ...[...byDay.keys()].map(countedOf));
  return monthsBetween(from, to).map((month) => ({
    month,
    weeks: weeksOfMonth(month).map((week) =>
      week.map((day) => {
        if (day === null) {
          return null;
        }
        const ofDay = byDay.get(day) ?? [];
        return {
          day,
          level: heatLevelOf(countedOf(day), most),
          records: ofDay,
          countedHours: countedOf(day),
          sessionHours: sum(ofDay, (one) => one.sessionHours),
          absences: ofDay.filter((one) => one.status === 'ABSENT').length,
        };
      }),
    ),
  }));
}

/**
 * Le mois à montrer d'abord : le dernier qui a quelque chose. Au début d'un mois, celui
 * d'aujourd'hui serait encore vide. Sans rien du tout, c'est quand même celui d'aujourd'hui.
 */
export function firstMonthOf(
  months: readonly string[],
  records: readonly PresenceRecord[],
  today: string,
): string | null {
  const current = months.find((one) => today.startsWith(one));
  const latest = records.map((one) => one.day).reduce((a, b) => (a > b ? a : b), '');
  return months.find((one) => latest.startsWith(one)) ?? current ?? months[0] ?? null;
}

function sum(records: readonly PresenceRecord[], read: (record: PresenceRecord) => number): number {
  return Math.round(records.reduce((total, one) => total + read(one), 0) * 100) / 100;
}
