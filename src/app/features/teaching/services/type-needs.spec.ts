import { ActivityBehaviour } from '../models/activity-type';
import { needsOf } from './type-needs';

describe('needsOf', () => {
  const nothing: ActivityBehaviour = {
    withModule: false,
    inGroups: false,
    withCompany: false,
    withCost: false,
    grantedBudgetRequired: false,
    presenceMode: 'NONE',
  };

  it('should always say how presence works, even when nothing else is needed', () => {
    expect(needsOf(nothing).map((one) => one.key)).toEqual(['teaching.types.presence.none']);
  });

  it('should list each need once', () => {
    const outing = { ...nothing, withCompany: true, withCost: true, grantedBudgetRequired: true };
    expect(needsOf({ ...outing, presenceMode: 'TEACHER' }).map((one) => one.icon)).toEqual([
      'building-office',
      'wallet',
      'lock',
      'chalkboard-teacher',
    ]);
  });
});
