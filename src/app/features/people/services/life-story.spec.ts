import { Progression } from '@core/progressions/models/progression';
import { Contract } from '../models/contract';
import { lifeStoryOf } from './life-story';

describe('lifeStoryOf', () => {
  const year: Progression = {
    id: 1,
    personId: 7,
    firstName: 'Amina',
    lastName: 'Abena',
    matricule: null,
    yearId: 10,
    yearStart: '2024-10-01',
    yearEnd: '2025-06-30',
    placementId: 3,
    className: 'X5',
    level: 5,
    hasSpecialties: true,
    departmentId: 1,
    promotionId: 1,
    promotionName: 'X2025',
    siteId: 1,
    siteName: 'Douala',
    result: 'GRADUATED',
    toConfirm: false,
    trainingPath: null,
    departures: [
      { date: '2024-11-10', reason: 'Santé', returnDate: '2025-01-15', returnReason: null },
    ],
  };
  const contract: Contract = {
    id: 9,
    personId: 7,
    type: 'VACATAIRE',
    state: 'ACTIVE',
    startDate: '2026-10-01',
    endDate: '2027-06-30',
    terminationReason: null,
    terms: null,
  };

  it('should tell the studies and the contracts of one person as one story', () => {
    const story = lifeStoryOf([year], [contract], '2026-12-30');
    expect(story.map((one) => one.kind)).toEqual([
      'contractEnd',
      'contractStart',
      'return',
      'departure',
      'enrolment',
    ]);
    expect(story[0]).toMatchObject({ planned: true });
    expect(story[1]).toMatchObject({ planned: false });
  });

  it('should keep a contract without dates, at the end', () => {
    const story = lifeStoryOf([year], [{ ...contract, startDate: null, endDate: null }], '');
    expect(story.at(-1)).toMatchObject({ kind: 'contractStart', date: null });
    expect(story.filter((one) => one.kind === 'contractEnd')).toEqual([]);
  });
});
