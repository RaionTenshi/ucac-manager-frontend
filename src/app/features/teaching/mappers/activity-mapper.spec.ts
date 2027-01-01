import { InvalidResponseError } from '@core/http/services/response-reader';
import { toActivity, toStaffChoice, toUsableGroups } from './activity-mapper';

describe('activity mapper', () => {
  const answer = {
    id: 5,
    name: 'Anglais',
    type: {
      id: 1,
      name: 'Cours',
      behaviour: {
        withModule: true,
        inGroups: false,
        withCompany: false,
        withCost: false,
        grantedBudgetRequired: false,
        presenceMode: 'TEACHER',
      },
      defence: false,
    },
    site: { id: 1, name: 'Douala' },
    classes: [
      {
        placementId: 4,
        className: 'X1',
        promotionId: 7,
        promotionName: 'P1',
        departmentId: 1,
        academicYearId: 3,
      },
    ],
    groups: [],
    companies: [],
    module: { lineId: 8, title: 'Anglais', titleEn: null, unitNumber: 'UE 1', semesterId: 1 },
    plannedHours: 40,
    archived: false,
  };

  it('should read an activity with and without a module or a total', () => {
    expect(toActivity(answer)).toMatchObject({
      classes: [{ yearId: 3 }],
      module: { lineId: 8 },
      plannedHours: 40,
      deleted: false,
    });
    expect(toActivity({ ...answer, module: null, plannedHours: null })).toMatchObject({
      module: null,
      plannedHours: null,
    });
    expect(() => toActivity({ ...answer, site: null })).toThrow(InvalidResponseError);
  });

  it('should leave out deleted groups, and say when a contract is over', () => {
    const group = { id: 1, name: 'G1', placementId: 4, archived: false };
    expect(toUsableGroups([group, { ...group, id: 2, archived: true }])).toEqual([
      { id: 1, name: 'G1', placementId: 4 },
    ]);
    expect(toStaffChoice({ personId: 2, contractState: 'ENDED' }).ended).toBe(true);
  });
});
