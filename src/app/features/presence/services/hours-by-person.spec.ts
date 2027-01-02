import { HoursLine } from '../models/staff-hours';
import { hoursByPerson, totalOf } from './hours-by-person';

const line = (personId: number, activityId: number, planned: number, done: number): HoursLine => ({
  personId,
  firstName: null,
  lastName: `N${personId}`,
  activityId,
  activityName: `A${activityId}`,
  planned,
  done,
  sessions: 2,
});

describe('hoursByPerson', () => {
  it('should add up the activities of each person', () => {
    const people = hoursByPerson([line(1, 1, 4, 3), line(2, 1, 4, 4), line(1, 2, 2, 0)]);
    expect(people).toHaveLength(2);
    expect(people[0]).toMatchObject({ personId: 1, planned: 6, done: 3, sessions: 4 });
    expect(people[0]?.activities.map((one) => one.activityId)).toEqual([1, 2]);
  });

  it('should not show the noise of decimals, nor fail on an empty list', () => {
    expect(totalOf([line(1, 1, 0.1, 0.1), line(1, 2, 0.2, 0.2)]).done).toBe(0.3);
    expect(hoursByPerson([])).toEqual([]);
  });
});
