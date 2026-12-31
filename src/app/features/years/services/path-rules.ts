import { AcademicYear } from '@core/academic-years/models/academic-year';
import { enrolmentYears } from '@core/enrolment/services/enrolment-choices';
import { Progression } from '@core/progressions/models/progression';
import { newestFirst } from '@core/progressions/services/path-reading';
import { SchoolClass } from '@core/school-structure/models/school-class';

/** Un temps passé hors de l'école, entre deux jours. */
export interface Absence {
  readonly start: string;
  readonly end: string;
}

/** Une année sur une marche de l'escalier. */
export interface Passage {
  readonly line: Progression;
  /** Vrai si l'étudiant refait cette marche après un redoublement. */
  readonly again: boolean;
  /** Les temps passés hors de l'école, pendant cette année ou juste après. */
  readonly absences: readonly Absence[];
}

export interface PathLevel {
  readonly level: number;
  readonly name: string;
  readonly passages: readonly Passage[];
}

/**
 * Le chemin fait, marche par marche, de la plus basse à la plus haute. Un étudiant ou un parent ne
 * peut pas lire la liste des classes : on ne montre alors que les marches connues.
 */
export function levelsOf(
  path: readonly Progression[],
  classes: readonly Pick<SchoolClass, 'level' | 'name'>[] | null,
): readonly PathLevel[] {
  const oldestFirst = [...newestFirst(path)].reverse();
  const names = new Map((classes ?? []).map((one) => [one.level, one.name]));
  for (const line of oldestFirst) {
    names.set(line.level, line.className);
  }
  return [...names]
    .sort(([a], [b]) => a - b)
    .map(([level, name]) => ({
      level,
      name,
      passages: oldestFirst.flatMap((line, index) =>
        line.level === level
          ? [
              {
                line,
                again: oldestFirst[index - 1]?.result === 'REPEATING',
                absences: absencesOf(line, oldestFirst[index + 1]),
              },
            ]
          : [],
      ),
    }));
}

function absencesOf(line: Progression, next: Progression | undefined): readonly Absence[] {
  const during = [...line.departures].reverse().flatMap((one) =>
    // Un retour le même jour corrige une erreur : l'étudiant n'est jamais parti.
    one.returnDate !== null && one.returnDate !== one.date
      ? [{ start: one.date, end: one.returnDate }]
      : [],
  );
  const lastDeparture = line.departures.find((one) => one.returnDate === null);
  return line.result === 'LEFT' && next
    ? [...during, { start: lastDeparture?.date ?? line.yearEnd, end: next.yearStart }]
    : during;
}

/** Ce qu'on peut faire maintenant dans le parcours d'un étudiant. */
export interface PathActions {
  /** Son année ouverte, s'il en a une. */
  readonly current: Progression | null;
  readonly departure: 'possible' | 'resultDecided' | null;
  readonly comeback: boolean;
  /** Les années où il peut revenir après un départ d'une année passée. */
  readonly reenrolmentYears: readonly AcademicYear[];
  readonly trainingPath: boolean;
}

export function actionsOf(
  path: readonly Progression[],
  years: readonly AcademicYear[],
  today: string,
): PathActions {
  const open = years.find((year) => year.state === 'OPEN');
  const latest = newestFirst(path)[0];
  const current = path.find((line) => line.yearId === open?.id) ?? null;
  return {
    current,
    departure: departureOf(current, today),
    // Une place dans l'année suivante a été donnée parce qu'il était parti.
    comeback: current?.result === 'LEFT' && latest?.id === current.id,
    reenrolmentYears:
      latest?.result === 'LEFT' && latest.yearId !== open?.id
        ? enrolmentYears(years).filter((year) => year.startDate > latest.yearStart)
        : [],
    trainingPath: current !== null && current.hasSpecialties && current.result !== 'LEFT',
  };
}

function departureOf(current: Progression | null, today: string): PathActions['departure'] {
  if (!current || current.result === 'LEFT' || today < current.yearStart) {
    return null;
  }
  return current.result === 'ENROLLED' ? 'possible' : 'resultDecided';
}

/** Les jours possibles pour un départ : dans l'année, pas dans le futur, pas avant le dernier retour. */
export function departureLimits(line: Progression, today: string): Absence {
  const returns = line.departures.map((one) => one.returnDate ?? '');
  return {
    start: [line.yearStart, ...returns].reduce((a, b) => (a > b ? a : b)),
    end: today < line.yearEnd ? today : line.yearEnd,
  };
}

/** Les jours possibles pour un retour : du jour du départ jusqu'à aujourd'hui. */
export function returnLimits(line: Progression, today: string): Absence {
  const departure = line.departures.find((one) => one.returnDate === null);
  return { start: departure?.date ?? line.yearStart, end: today };
}

/** Le prochain étudiant sans PFI, après celui-ci dans la liste, puis depuis le début. */
export function nextWithoutPath(
  lines: readonly Progression[],
  personId: number,
): Progression | null {
  const place = lines.findIndex((line) => line.personId === personId);
  const ordered = [...lines.slice(place + 1), ...lines.slice(0, Math.max(place, 0))];
  return ordered.find((line) => needsPath(line)) ?? null;
}

export function needsPath(line: Progression): boolean {
  return line.hasSpecialties && line.trainingPath === null && line.result !== 'LEFT';
}

/** « 2026-2027 » */
export function yearNameOf(line: Pick<Progression, 'yearStart' | 'yearEnd'>): string {
  return `${line.yearStart.slice(0, 4)}-${line.yearEnd.slice(0, 4)}`;
}
