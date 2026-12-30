import { Grant, Scope } from '../models/grant';
import { covers } from './covers';

function grant(scope: Scope, targetId: number | null = null): Grant {
  return { permission: 'REFERENTIEL.MODIFIER', scope, targetId };
}

describe('covers', () => {
  it('should cover everything with the whole school', () => {
    expect(covers(grant('SCHOOL'), {})).toBe(true);
    expect(covers(grant('SCHOOL'), { departmentId: 1 })).toBe(true);
  });

  it('should cover a promotion through its department', () => {
    const promotion = { promotionId: 7, departmentId: 1 };
    expect(covers(grant('DEPARTMENT', 1), promotion)).toBe(true);
    expect(covers(grant('DEPARTMENT', 2), promotion)).toBe(false);
    expect(covers(grant('PROMOTION', 7), promotion)).toBe(true);
    expect(covers(grant('PROMOTION', 8), promotion)).toBe(false);
  });

  it('should not mix up a site and a department that have the same number', () => {
    expect(covers(grant('SITE', 1), { siteId: 1 })).toBe(true);
    expect(covers(grant('SITE', 1), { departmentId: 1 })).toBe(false);
  });

  it('should ask for the whole school when no item is given', () => {
    expect(covers(grant('DEPARTMENT', 1), {})).toBe(false);
    expect(covers(grant('SITE'), {})).toBe(false);
  });

  it('should not cover an item with a personal scope', () => {
    for (const scope of ['OWN', 'CHILDREN', 'OWN_PROMOTION'] as const) {
      expect(covers(grant(scope), { promotionId: 7, departmentId: 1 })).toBe(false);
    }
  });
});
