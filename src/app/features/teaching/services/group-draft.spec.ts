import { ClassGroup } from '../models/class-group';
import {
  changesIn,
  draftOf,
  groupsFor,
  moveStudents,
  purposesOf,
  rivalsOf,
  sameGroups,
} from './group-draft';

const group = (id: number, members: readonly number[], unitIds: readonly number[] = []) =>
  ({
    id,
    members: members.map((personId) => ({ personId })),
    units: unitIds.map((unit) => ({ id: unit, number: `UE ${unit}` })),
  }) as unknown as ClassGroup;

describe('group draft', () => {
  const groups = [group(1, [10, 11]), group(2, [12]), group(3, [10], [7])];

  it('should swap two students in one sending, without touching the other goal', () => {
    let draft = moveStudents(draftOf(groups), [1, 2], [10], 2);
    draft = moveStudents(draft, [1, 2], [12], 1);
    expect(changesIn(draft, groups)).toEqual([
      { groupId: 1, studentIds: [11, 12] },
      { groupId: 2, studentIds: [10] },
    ]);
  });

  it('should send nothing when everyone is back in their place', () => {
    const away = moveStudents(draftOf(groups), [1, 2], [10], null);
    expect(changesIn(away, groups)).toEqual([{ groupId: 1, studentIds: [11] }]);
    expect(changesIn(moveStudents(away, [1, 2], [10], 1), groups)).toEqual([]);
  });

  it('should sort the groups by what they are for', () => {
    expect(purposesOf(groups).map((one) => one.key)).toEqual(['', '7']);
    expect(purposesOf([]).map((one) => one.key)).toEqual(['']);
    expect(groupsFor('7', groups).map((one) => one.id)).toEqual([3]);
  });

  it('should know which groups take the place of others', () => {
    const many = [...groups, group(4, [13], [8]), group(5, [14], [7, 8])];
    const rivals = (key: string) => {
      const purpose = purposesOf(many).find((one) => one.key === key);
      return purpose && rivalsOf(purpose, many).map((one) => one.id);
    };
    expect(rivals('')).toEqual([3, 4, 5]);
    expect(rivals('7')).toEqual([1, 2, 5]);
  });

  it('should see that someone else changed the groups', () => {
    expect(sameGroups(groups, [group(1, [11, 10]), group(2, [12]), group(3, [10], [7])])).toBe(
      true,
    );
    expect(sameGroups(groups, [group(1, [10]), group(2, [12]), group(3, [10], [7])])).toBe(false);
    expect(sameGroups(groups, groups.slice(1))).toBe(false);
  });
});
