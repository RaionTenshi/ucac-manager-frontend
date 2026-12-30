/*
 * Un jour du calendrier est un texte « 2026-12-30 ». Dans cet ordre (année, mois, jour), comparer
 * deux textes avec < ou > compare aussi les deux jours.
 */

/** Le jour affiché par l'horloge de l'utilisateur. */
export function calendarDayOf(moment: Date): string {
  const month = String(moment.getMonth() + 1).padStart(2, '0');
  const day = String(moment.getDate()).padStart(2, '0');
  return `${moment.getFullYear()}-${month}-${day}`;
}

export function addDays(day: string, count: number): string {
  const moment = new Date(`${day}T00:00:00Z`);
  moment.setUTCDate(moment.getUTCDate() + count);
  return moment.toISOString().slice(0, day.length);
}
