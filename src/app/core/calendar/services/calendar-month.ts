import { addDays } from './calendar-day';
import { weekOf } from './calendar-week';

/* Un mois est un texte « 2026-11 ». Comme pour les jours, < et > comparent aussi les mois. */

const MONTH_LENGTH = '2026-11'.length;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface DayRange {
  readonly from: string;
  readonly to: string;
}

export function monthOf(day: string): string {
  return day.slice(0, MONTH_LENGTH);
}

/** Un mois lu dans l'adresse. N'importe qui peut l'écrire : une valeur fausse est ignorée. */
export function calendarMonthFrom(text: string | null | undefined): string | null {
  return text && MONTH.test(text) ? text : null;
}

/** Le premier et le dernier jour du mois. */
export function daysOfMonth(month: string): DayRange {
  const from = `${month}-01`;
  // Le 32e jour après le 1er est toujours dans le mois suivant.
  const next = `${monthOf(addDays(from, 31))}-01`;
  return { from, to: addDays(next, -1) };
}

/** Tous les mois touchés entre deux jours, dans l'ordre. */
export function monthsBetween(start: string, end: string): readonly string[] {
  const months: string[] = [];
  for (let month = monthOf(start); month <= monthOf(end); month = monthOf(nextMonthDay(month))) {
    months.push(month);
  }
  return months;
}

/** Les semaines d'un mois, du lundi au dimanche. Un jour d'un autre mois est `null`. */
export function weeksOfMonth(month: string): readonly (readonly (string | null)[])[] {
  const { from, to } = daysOfMonth(month);
  const weeks: (readonly (string | null)[])[] = [];
  for (let day = from; (weekOf(day)[0] ?? day) <= to; day = addDays(day, 7)) {
    weeks.push(weekOf(day).map((one) => (monthOf(one) === month ? one : null)));
  }
  return weeks;
}

function nextMonthDay(month: string): string {
  return addDays(daysOfMonth(month).to, 1);
}
