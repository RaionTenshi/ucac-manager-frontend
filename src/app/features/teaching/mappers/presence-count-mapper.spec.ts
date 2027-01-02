import { toPresenceCounts } from './presence-count-mapper';

describe('toPresenceCounts', () => {
  it('should count a late student as present', () => {
    const line = { sessionId: 4, expected: 30, present: 20, late: 3, absent: 5, justified: 2 };
    expect(toPresenceCounts([line])).toEqual([
      { sessionId: 4, expected: 30, attended: 23, late: 3 },
    ]);
    expect(() => toPresenceCounts([{ ...line, late: null }])).toThrow();
  });
});
