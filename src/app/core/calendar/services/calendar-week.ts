import { addDays } from './calendar-day';

const WEEK_DAYS = 7;
const CALENDAR_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Le lundi de la semaine d'un jour. */
export function mondayOf(day: string): string {
  // `getUTCDay` compte à partir du dimanche (0). On veut compter à partir du lundi.
  const sinceMonday = (new Date(`${day}T00:00:00Z`).getUTCDay() + WEEK_DAYS - 1) % WEEK_DAYS;
  return addDays(day, -sinceMonday);
}

/** Les sept jours de la semaine d'un jour, du lundi au dimanche. */
export function weekOf(day: string): readonly string[] {
  const monday = mondayOf(day);
  return Array.from({ length: WEEK_DAYS }, (_one, index) => addDays(monday, index));
}

/** Un jour lu dans l'adresse. Le 31 février n'existe pas : il est ignoré. */
export function calendarDayFrom(text: string | null | undefined): string | null {
  if (!text || !CALENDAR_DAY.test(text)) {
    return null;
  }
  const moment = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(moment.getTime()) && moment.toISOString().startsWith(text) ? text : null;
}
