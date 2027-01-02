import { toOwnSignatures, toPresenceSheet, toSignedAt } from './presence-mappers';

const session = {
  id: 1,
  activity: {
    id: 2,
    name: 'Anglais',
    typeName: 'Cours',
    classNames: ['X1'],
    moduleTitle: null,
    moduleTitleEn: null,
    presenceMode: 'TEACHER',
    siteId: 1,
    siteName: 'Douala',
  },
  start: '2027-01-12T08:00:00+01:00',
  end: '2027-01-12T12:00:00+01:00',
  state: 'RUNNING',
  hosts: [],
  building: null,
  cancellation: null,
  description: null,
  signatures: [],
};
const student = {
  personId: 7,
  lastName: 'Abena',
  firstName: 'nonrenseigne',
  matricule: null,
  signatures: [{ number: 1, status: 'ABSENT', signedAt: null, positionChecked: false }],
  suggested: 'LATE',
  status: null,
  justification: null,
};
const sheet = (students: unknown[]) => ({ session, openings: [], students, toActOn: false });

describe('presence mappers', () => {
  it('should read a sheet, without the placeholder kept for a missing name', () => {
    expect(toPresenceSheet(sheet([student])).students).toEqual([
      {
        personId: 7,
        lastName: 'Abena',
        firstName: null,
        marks: [{ number: 1, present: false, signedAt: null }],
        suggested: 'LATE',
        status: null,
        justification: null,
      },
    ]);
  });

  it('should refuse an unknown status instead of showing something wrong', () => {
    expect(() => toPresenceSheet(sheet([{ ...student, suggested: 'MAYBE' }]))).toThrow();
  });

  it('should read the signatures of a student, and the time of a new one', () => {
    const signatures = [
      { number: 1, hours: 3, opened: false, status: null, signedAt: null, positionChecked: false },
    ];
    expect(toOwnSignatures({ status: null, signatures })).toEqual([signatures[0]]);
    expect(Date.parse(toSignedAt({ signedAt: '2027-01-12T08:04:00+01:00' }))).toBe(
      Date.parse('2027-01-12T07:04:00Z'),
    );
    expect(() => toSignedAt({})).toThrow();
  });
});
