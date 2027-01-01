import { Activity } from '../models/activity';
import { ActivityHours } from '../models/activity-hours';
import { activityLines } from './activity-lines';

const activity = (id: number, name: string) => ({ id, name }) as Activity;
const hours = (announced: number | null, planned: number): ActivityHours => ({
  announced,
  planned,
  doneForStudents: 0,
  doneForStaff: 0,
});

describe('activityLines', () => {
  it('should start with the one that lacks the most hours, and end with those without a total', () => {
    const lines = activityLines(
      [activity(1, 'Visite'), activity(2, 'Anglais'), activity(3, 'Maths'), activity(4, 'Bal')],
      new Map([
        [1, hours(null, 4)],
        [2, hours(40, 30)],
        [3, hours(40, 10)],
        [4, hours(10, 12)],
      ]),
    );
    expect(lines.map((one) => [one.activity.name, one.missing])).toEqual([
      ['Maths', 30],
      ['Anglais', 10],
      ['Bal', 0],
      ['Visite', null],
    ]);
  });

  it('should sort by name when the hours cannot be seen', () => {
    const lines = activityLines([activity(1, 'Visite'), activity(2, 'Anglais')], new Map());
    expect(lines.map((one) => one.activity.name)).toEqual(['Anglais', 'Visite']);
    expect(lines[0]?.hours).toBeNull();
  });
});
