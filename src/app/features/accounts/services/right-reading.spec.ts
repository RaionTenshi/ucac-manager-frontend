import { Grant } from '@core/auth/models/grant';
import { RIGHT_DOMAINS, RIGHT_KEYS } from '../models/right-texts';
import { Right, Role } from '../models/role';
import { groupByDomain, isWithoutEffect, useOf, widestScopeOf } from './right-reading';

const RIGHTS: readonly Right[] = [
  { code: 'COURS.VOIR', description: '', scopes: ['PROMOTION', 'SCHOOL'], used: true },
  { code: 'GROUPE.VOIR', description: '', scopes: [], used: false },
];
const grant = (permission: string, scope: Grant['scope'] = 'SCHOOL'): Grant => ({
  permission,
  scope,
  targetId: null,
});
const role = (grants: readonly Grant[], allRights = false): Role => ({
  id: 1,
  name: 'Essai',
  allRights,
  staffOnly: false,
  deleted: false,
  grants,
});

describe('right reading', () => {
  it('should tell a useful right from one that opens nothing', () => {
    expect(useOf(grant('COURS.VOIR'), RIGHTS)).toBe('useful');
    expect(useOf(grant('COURS.VOIR', 'OWN'), RIGHTS)).toBe('wrongScope');
    expect(useOf(grant('GROUPE.VOIR'), RIGHTS)).toBe('unused');
    expect(useOf(grant('INCONNU.VOIR'), RIGHTS)).toBe('unused');
  });

  it('should flag a role without effect, but never the administrator', () => {
    expect(isWithoutEffect(role([]), RIGHTS)).toBe(true);
    expect(isWithoutEffect(role([grant('GROUPE.VOIR')]), RIGHTS)).toBe(true);
    expect(isWithoutEffect(role([grant('GROUPE.VOIR'), grant('COURS.VOIR')]), RIGHTS)).toBe(false);
    expect(isWithoutEffect(role([], true), RIGHTS)).toBe(false);
  });

  it('should find the widest scope', () => {
    expect(widestScopeOf(role([grant('A.B', 'OWN'), grant('A.C', 'SITE')]))).toBe('SITE');
    expect(widestScopeOf(role([]))).toBeNull();
    expect(widestScopeOf(role([], true))).toBe('SCHOOL');
  });

  it('should keep a right of an unknown domain, at the end', () => {
    const groups = groupByDomain(['NOUVEAU.VOIR', 'COURS.VOIR'], (code) => code);
    expect(groups.map((group) => group.items)).toEqual([['COURS.VOIR'], ['NOUVEAU.VOIR']]);
  });

  it('should have a domain for each right it can name', () => {
    const prefixes = RIGHT_DOMAINS.map((domain) => domain.prefix);
    for (const code of Object.keys(RIGHT_KEYS)) {
      expect(prefixes).toContain(code.split('.')[0]);
    }
  });
});
