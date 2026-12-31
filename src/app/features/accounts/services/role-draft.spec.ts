import { Grant } from '@core/auth/models/grant';
import { Right } from '../models/role';
import { RoleDraft, sameGrants } from './role-draft';

const SEE: Right = {
  code: 'COURS.VOIR',
  description: '',
  scopes: ['PROMOTION', 'SCHOOL'],
  used: true,
};
const CREATE: Right = { code: 'COURS.CREER', description: '', scopes: ['SCHOOL'], used: true };
const seeOne: Grant = { permission: 'COURS.VOIR', scope: 'PROMOTION', targetId: 4 };

describe('RoleDraft', () => {
  it('should start with nothing to save', () => {
    const draft = new RoleDraft([seeOne]);
    expect(draft.dirty()).toBe(false);
    expect(draft.grants()).toEqual([seeOne]);
  });

  it('should write the only possible scope by itself, and wait for the others', () => {
    const draft = new RoleDraft();
    draft.check(CREATE);
    draft.check(SEE);
    expect(draft.incomplete()).toEqual(['COURS.VOIR']);
    draft.setScope('COURS.VOIR', 'PROMOTION');
    expect(draft.incomplete()).toEqual(['COURS.VOIR']);
    draft.setTarget('COURS.VOIR', 4);
    expect(draft.incomplete()).toEqual([]);
    expect(draft.changes().added).toHaveLength(2);
  });

  it('should give its scope back to a right that is ticked again', () => {
    const draft = new RoleDraft([seeOne]);
    draft.uncheck('COURS.VOIR');
    expect(draft.changes().removed).toEqual([seeOne]);
    draft.check(SEE);
    expect(draft.dirty()).toBe(false);
  });

  it('should forget the target when the scope changes', () => {
    const draft = new RoleDraft([seeOne]);
    draft.setScope('COURS.VOIR', 'SCHOOL');
    const to = { permission: 'COURS.VOIR', scope: 'SCHOOL', targetId: null };
    expect(draft.changes().changed).toEqual([{ from: seeOne, to }]);
  });

  it('should ignore a target for a right that is not ticked', () => {
    const draft = new RoleDraft();
    draft.setTarget('COURS.VOIR', 4);
    expect(draft.choices().size).toBe(0);
  });

  it('should add copied rights without touching those already ticked', () => {
    const draft = new RoleDraft([seeOne]);
    const create: Grant = { permission: 'COURS.CREER', scope: 'SCHOOL', targetId: null };
    draft.add([{ ...seeOne, targetId: 9 }, create]);
    expect(draft.choices().get('COURS.VOIR')?.targetId).toBe(4);
    expect(draft.changes().added).toEqual([create]);
  });

  it('should spread one scope and name the rights that refuse it', () => {
    const draft = new RoleDraft();
    draft.check(SEE);
    draft.check(CREATE);
    expect(draft.spread([SEE, CREATE], { scope: 'PROMOTION', targetId: 4 })).toEqual([
      'COURS.CREER',
    ]);
    expect(draft.choices().get('COURS.VOIR')).toEqual({ scope: 'PROMOTION', targetId: 4 });
    expect(draft.choices().get('COURS.CREER')?.scope).toBe('SCHOOL');
  });

  it('should compare grants whatever their order', () => {
    const other: Grant = { permission: 'COURS.CREER', scope: 'SCHOOL', targetId: null };
    expect(sameGrants([seeOne, other], [other, seeOne])).toBe(true);
    expect(sameGrants([seeOne], [{ ...seeOne, targetId: 5 }])).toBe(false);
    expect(sameGrants([seeOne], [])).toBe(false);
  });
});
