import { toClosingCheck, toPreparationCheck, toResultCounts } from './year-mappers';

const STUDENT = {
  personId: 4,
  firstName: null,
  lastName: 'Abena',
  promotionName: 'X2031',
  className: 'X1',
};

describe('year mappers', () => {
  it('should read who blocks a closing, even without a first name', () => {
    const check = toClosingCheck({
      possible: false,
      undecided: 1,
      toConfirm: 0,
      unfinishedSessions: 3,
      students: { items: [{ ...STUDENT, reason: 'UNDECIDED' }], total: 1 },
      evaluations: [
        {
          evaluationId: 1,
          name: 'CCTL',
          promotionName: 'X2031',
          className: 'X1',
          unitNumber: 'UE1',
          sessionName: null,
        },
      ],
    });
    expect(check.students.items[0]).toMatchObject({ firstName: null, reason: 'UNDECIDED' });
    expect(check.evaluations[0]?.sessionName).toBeNull();
  });

  it('should read who has no place yet', () => {
    const missing = {
      items: [{ ...STUDENT, result: 'REPEATING', missing: 'PLACEMENT' }],
      total: 1,
    };
    expect(toPreparationCheck({ complete: false, missing }).missing.items[0]).toMatchObject({
      result: 'REPEATING',
      missing: 'PLACEMENT',
    });
  });

  it('should refuse an answer that the API does not describe', () => {
    const count = {
      promotionId: 1,
      promotionName: 'X2031',
      className: 'X1',
      result: 'ENROLLED',
      count: 3,
    };
    expect(toResultCounts([count])).toEqual([count]);
    expect(() => toResultCounts([{ ...count, result: 'PAUSED' }])).toThrow();
    expect(() => toPreparationCheck({ missing: { items: [], total: 0 } })).toThrow();
  });
});
