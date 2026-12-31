import { calendarDayOf } from '@core/calendar/services/calendar-day';

/*
 * L'API parle en moments précis, l'utilisateur en jours. Un rôle « jusqu'au 30 juin » marche encore
 * le 30 juin au soir.
 */

export function startOfDay(day: string): string {
  return new Date(`${day}T00:00:00`).toISOString();
}

export function endOfDay(day: string): string {
  return new Date(`${day}T23:59:59`).toISOString();
}

export function firstDayOf(start: string): string {
  return calendarDayOf(new Date(start));
}

/** Une fin à minuit pile termine la veille : ce jour-là, le rôle ne marche plus. */
export function lastDayOf(end: string): string {
  return calendarDayOf(new Date(Date.parse(end) - 1));
}
