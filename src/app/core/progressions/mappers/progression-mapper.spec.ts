import { toProgressions } from './progression-mapper';

const LINE = {
  id: 9,
  student: { personId: 4, firstName: 'Amina', lastName: null, matricule: 'X30-004' },
  year: { id: 12, startDate: '2026-10-01', endDate: '2027-06-30' },
  place: {
    placementId: 3,
    classId: 4,
    className: 'X4',
    level: 4,
    hasSpecialties: true,
    departmentId: 1,
    promotionId: 2,
    promotionName: 'X2028',
    siteId: 1,
    siteName: 'Douala',
  },
  result: 'PROMOTED',
  toConfirm: true,
  trainingPath: { id: 1, name: 'PFI', specialtyId: 5, specialtyName: 'Informatique' },
  departure: null,
  departures: [{ date: '2026-11-10', reason: 'Voyage' }],
};

describe('toProgressions', () => {
  it('should flatten a year of a student', () => {
    const [year] = toProgressions([LINE]);
    expect(year).toMatchObject({
      personId: 4,
      lastName: null,
      yearId: 12,
      placementId: 3,
      className: 'X4',
      level: 4,
      toConfirm: true,
      trainingPath: { name: 'PFI', specialtyName: 'Informatique' },
    });
    expect(year?.departures[0]).toMatchObject({ reason: 'Voyage', returnDate: null });
  });

  it('should accept a year without a training path', () => {
    expect(toProgressions([{ ...LINE, trainingPath: null }])[0]?.trainingPath).toBeNull();
  });

  it('should refuse an unknown result, or an answer that does not say what is to confirm', () => {
    expect(() => toProgressions([{ ...LINE, result: 'PAUSED' }])).toThrow();
    expect(() => toProgressions([{ ...LINE, toConfirm: undefined }])).toThrow();
  });
});
