import { toContract, toStaffMember } from './contract-mapper';
import { toChildren, toParents } from './family-mapper';
import { toPerson, toPersonSummary } from './person-mapper';
import { toProgressions, toStudentSummary } from './student-mapper';

describe('people mappers', () => {
  const person = { id: 1, primaryEmail: 'a@example.test', situations: ['PARENT', 'STUDENT'] };

  it('should keep a missing name or date as null, never as an invented value', () => {
    expect(toPersonSummary(person)).toEqual({
      id: 1,
      firstName: null,
      lastName: null,
      birthDate: null,
      email: 'a@example.test',
      situations: ['STUDENT', 'PARENT'],
    });
  });

  it('should refuse a situation, a sex or a list that the API does not describe', () => {
    expect(() => toPersonSummary({ ...person, situations: ['ALUMNI'] })).toThrow();
    expect(() => toPerson({ ...person, nationalityIds: [], sex: 'X' })).toThrow();
    expect(() => toPerson({ ...person, nationalityIds: ['1'] })).toThrow();
  });

  it('should read a permanent contract without terms, and old terms with gaps', () => {
    const contract = { id: 3, personId: 1, type: 'PERMANENT', state: 'ACTIVE' };
    expect(toContract(contract)).toMatchObject({ startDate: null, endDate: null, terms: null });
    expect(
      toContract({ ...contract, type: 'VACATAIRE', vacataireTerms: { hourlyRate: 9000 } }).terms,
    ).toEqual({ categoryId: null, category: null, hourlyRate: 9000, outsidePosition: null });
    expect(() => toContract({ ...contract, state: 'LOST' })).toThrow();
  });

  it('should read the lines of the directory', () => {
    expect(toStudentSummary({ personId: 1, matricule: 'X1', result: null }).result).toBeNull();
    expect(
      toStaffMember({ personId: 1, contractState: 'ENDED', contractType: 'PERMANENT' }),
    ).toMatchObject({ contractState: 'ENDED', contractEndDate: null });
  });

  it('should read the other end of a family link from both sides', () => {
    const link = { parentId: 4, studentId: 2, kind: 'MOTHER', mainContact: true, active: true };
    expect(toParents([link])[0]?.personId).toBe(4);
    expect(toChildren([link])[0]?.personId).toBe(2);
  });

  it('should flatten a year of a student', () => {
    const [year] = toProgressions([
      {
        id: 9,
        year: { startDate: '2026-10-01', endDate: '2027-06-30' },
        place: {
          className: 'X4',
          departmentId: 1,
          promotionId: 2,
          promotionName: 'X2028',
          siteId: 1,
          siteName: 'Douala',
        },
        result: 'ENROLLED',
        trainingPath: { id: 1, name: 'PFI' },
        departures: [{ date: '2026-11-10', reason: 'Voyage' }],
      },
    ]);
    expect(year).toMatchObject({ className: 'X4', trainingPath: 'PFI', yearStart: '2026-10-01' });
    expect(year?.departures[0]).toMatchObject({ reason: 'Voyage', returnDate: null });
  });
});
