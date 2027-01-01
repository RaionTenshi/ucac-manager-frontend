/**
 * L'heure de l'école. Une séance a lieu à Douala : un parent à Paris doit lire 8 h, comme son enfant.
 * Le serveur compte dans le même fuseau.
 */
export const SCHOOL_TIME_ZONE = 'Africa/Douala';

/** Ce que montrent un calendrier et une horloge au mur : « 2027-01-12 » et « 08:00 ». */
export interface WallClock {
  readonly day: string;
  readonly time: string;
}

const MINUTE_MS = 60_000;
const HOUR_MINUTES = 60;

const schoolWall = wallFormatter(SCHOOL_TIME_ZONE);

/** Le jour et l'heure d'un moment, à l'école. */
export function schoolClockOf(moment: string | Date): WallClock {
  return read(schoolWall, new Date(moment));
}

/** Écrit un jour et une heure de l'école comme l'API le demande : « 2027-01-12T08:00:00+01:00 ». */
export function toSchoolMoment(day: string, time: string): string {
  const asUtc = Date.parse(`${day}T${time}:00Z`);
  const shown = read(schoolWall, new Date(asUtc));
  const offset = (Date.parse(`${shown.day}T${shown.time}:00Z`) - asUtc) / MINUTE_MS;
  const size = Math.abs(offset);
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  const hours = twoDigits(Math.floor(size / HOUR_MINUTES));
  return `${day}T${time}:00${offset < 0 ? '-' : '+'}${hours}:${twoDigits(size % HOUR_MINUTES)}`;
}

/** Faux quand l'appareil est réglé sur une autre heure : l'app le dit alors à l'utilisateur. */
export function isOnSchoolTime(now: Date, deviceZone?: string): boolean {
  const [school, device] = [read(schoolWall, now), read(wallFormatter(deviceZone), now)];
  return school.day === device.day && school.time === device.time;
}

function wallFormatter(timeZone?: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

function read(formatter: Intl.DateTimeFormat, moment: Date): WallClock {
  const parts = formatter.formatToParts(moment);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((one) => one.type === type)?.value ?? '';
  return {
    day: `${part('year')}-${part('month')}-${part('day')}`,
    time: `${part('hour')}:${part('minute')}`,
  };
}
