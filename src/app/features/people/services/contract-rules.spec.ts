import { Contract } from '../models/contract';
import { endsSoon, gapsOf, latestFirst, renewalOf, terminationObstacleOf } from './contract-rules';

describe('contract rules', () => {
  const vacataire: Contract = {
    id: 1,
    personId: 7,
    type: 'VACATAIRE',
    state: 'ACTIVE',
    startDate: '2026-10-01',
    endDate: '2027-06-30',
    terminationReason: null,
    terms: { categoryId: 2, category: 'Expert', hourlyRate: 12000, outsidePosition: 'Ingénieur' },
  };
  const permanent: Contract = { ...vacataire, type: 'PERMANENT', endDate: null, terms: null };

  it('should list what is missing, without asking a permanent contract for an end', () => {
    expect(gapsOf(vacataire)).toEqual([]);
    expect(gapsOf({ ...permanent, startDate: null })).toEqual(['START_DATE']);
    expect(gapsOf({ ...vacataire, startDate: null, endDate: null, terms: null })).toEqual([
      'START_DATE',
      'END_DATE',
      'CATEGORY',
      'OUTSIDE_POSITION',
      'HOURLY_RATE',
    ]);
  });

  it('should say why a contract cannot be ended', () => {
    expect(terminationObstacleOf(vacataire)).toBeNull();
    expect(terminationObstacleOf(permanent)).toBeNull();
    expect(terminationObstacleOf({ ...permanent, startDate: null })).toBe('startMissing');
    expect(terminationObstacleOf({ ...permanent, endDate: '2027-01-31' })).toBe('finished');
    expect(terminationObstacleOf({ ...vacataire, state: 'ENDED' })).toBe('finished');
    expect(terminationObstacleOf({ ...vacataire, terminationReason: 'Départ' })).toBe('finished');
  });

  it('should warn 30 days before the end, not 31', () => {
    expect(endsSoon(vacataire, '2027-05-31')).toBe(true);
    expect(endsSoon(vacataire, '2027-05-30')).toBe(false);
    expect(endsSoon(permanent, '2027-05-31')).toBe(false);
  });

  it('should renew from the next day, and invent nothing', () => {
    expect(renewalOf(vacataire)).toEqual({
      type: 'VACATAIRE',
      startDate: '2027-07-01',
      categoryId: 2,
      hourlyRate: 12000,
      outsidePosition: 'Ingénieur',
    });
    expect(renewalOf({ ...vacataire, endDate: null, terms: null })).toMatchObject({
      startDate: null,
      hourlyRate: null,
    });
  });

  it('should put the latest contract first, and an unknown start last', () => {
    const unknown = { ...vacataire, id: 2, startDate: null };
    const older = { ...vacataire, id: 3, startDate: '2020-01-01' };
    expect(latestFirst([unknown, older, vacataire]).map((one) => one.id)).toEqual([1, 3, 2]);
  });
});
