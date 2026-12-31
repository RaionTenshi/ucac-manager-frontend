import { Grant } from '@core/auth/models/grant';
import { Right, Role } from '../models/role';
import { aimsAtPromotion, copyGrants } from './grant-copy';

const RIGHTS: readonly Right[] = [
  { code: 'COURS.VOIR', description: '', scopes: ['PROMOTION', 'SCHOOL'], used: true },
  { code: 'COURS.CREER', description: '', scopes: ['SCHOOL'], used: true },
  { code: 'GROUPE.VOIR', description: '', scopes: [], used: false },
];
const see: Grant = { permission: 'COURS.VOIR', scope: 'PROMOTION', targetId: 1 };
const create: Grant = { permission: 'COURS.CREER', scope: 'SCHOOL', targetId: null };
const unused: Grant = { permission: 'GROUPE.VOIR', scope: 'PROMOTION', targetId: 1 };
const role: Role = {
  id: 1,
  name: 'Pilote X2028',
  allRights: false,
  staffOnly: true,
  deleted: false,
  grants: [see, create, unused],
};

describe('grant copy', () => {
  it('should aim at the chosen promotion and leave useless rights aside', () => {
    expect(copyGrants(role, 2, RIGHTS, () => true)).toEqual({
      grants: [{ ...see, targetId: 2 }, create],
      leftAside: ['GROUPE.VOIR'],
    });
  });

  it('should leave aside what the user may not give', () => {
    const mayGive = (grant: Grant) => grant.permission === 'COURS.VOIR';
    expect(copyGrants(role, null, RIGHTS, mayGive)).toEqual({
      grants: [see],
      leftAside: ['COURS.CREER', 'GROUPE.VOIR'],
    });
  });

  it('should only ask for a promotion when a right aims at one', () => {
    expect(aimsAtPromotion(role)).toBe(true);
    expect(aimsAtPromotion({ ...role, grants: [create] })).toBe(false);
  });
});
