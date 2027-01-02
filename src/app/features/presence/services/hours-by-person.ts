import { Hours, HoursLine, PersonHours } from '../models/staff-hours';

/** Réunit les lignes d'une même personne. Le serveur en donne une par activité. */
export function hoursByPerson(lines: readonly HoursLine[]): readonly PersonHours[] {
  const people = new Map<number, HoursLine[]>();
  for (const line of lines) {
    people.set(line.personId, [...(people.get(line.personId) ?? []), line]);
  }
  return [...people.values()].flatMap((activities) => {
    const [first] = activities;
    return first
      ? [
          {
            personId: first.personId,
            firstName: first.firstName,
            lastName: first.lastName,
            ...totalOf(activities),
            activities,
          },
        ]
      : [];
  });
}

export function totalOf(lines: readonly Hours[]): Hours {
  const add = (read: (one: Hours) => number) =>
    // Les heures ont deux décimales au plus : on efface le bruit des calculs, comme 0,1 + 0,2.
    Math.round(lines.reduce((sum, one) => sum + read(one), 0) * 100) / 100;
  return {
    planned: add((one) => one.planned),
    done: add((one) => one.done),
    sessions: add((one) => one.sessions),
  };
}
