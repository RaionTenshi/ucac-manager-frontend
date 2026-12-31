import { TestBed } from '@angular/core/testing';
import { Grant } from '@core/auth/models/grant';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Role } from '../models/role';
import { AccessRights } from './access-rights';

const grant = (scope: Grant['scope'], targetId: number | null = null): Grant => ({
  permission: 'COURS.VOIR',
  scope,
  targetId,
});
const role = (grants: readonly Grant[], allRights = false): Role => ({
  id: 1,
  name: 'Essai',
  allRights,
  staffOnly: false,
  deleted: false,
  grants,
});

function rightsWith(grants: readonly Grant[], administrator = false): AccessRights {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      {
        provide: CurrentAccount,
        useValue: {
          user: () => ({ accountId: 5, administrator, grants }),
          has: () => false,
          can: () => false,
        },
      },
    ],
  });
  return TestBed.inject(AccessRights);
}

describe('AccessRights', () => {
  it('should let someone give a right they have for the whole school, with any scope', () => {
    expect(rightsWith([grant('SCHOOL')]).mayGive(grant('PROMOTION', 4))).toBe(true);
  });

  it('should only let the same scope and target be given otherwise', () => {
    const access = rightsWith([grant('PROMOTION', 4)]);
    expect(access.mayGive(grant('PROMOTION', 4))).toBe(true);
    expect(access.mayGive(grant('PROMOTION', 5))).toBe(false);
    expect(access.mayGive(grant('SCHOOL'))).toBe(false);
  });

  it('should refuse a role as soon as one right is missing', () => {
    const other = { ...grant('SCHOOL'), permission: 'COURS.CREER' };
    expect(rightsWith([grant('SCHOOL')]).mayGiveRole(role([grant('OWN'), other]))).toBe(false);
  });

  it('should keep the administrator role for administrators', () => {
    expect(rightsWith([grant('SCHOOL')]).mayGiveRole(role([], true))).toBe(false);
    expect(rightsWith([], true).mayGiveRole(role([], true))).toBe(true);
  });

  it('should recognise its own account', () => {
    expect([rightsWith([]).isOwn(5), rightsWith([]).isOwn(6)]).toEqual([true, false]);
  });
});
