import { StaffMember } from '../models/contract';
import { staffRow, studentRow } from './directory-rows';

describe('directory rows', () => {
  const name = { firstName: 'Amina', lastName: 'Abena' };

  it('should call a student without a place this year a former one', () => {
    const student = { ...name, personId: 1, matricule: null, promotionName: null, className: null };
    expect(studentRow({ ...student, result: null }).statuses[0]?.key).toBe('people.former');
    expect(studentRow({ ...student, result: 'ENROLLED' }).statuses[0]?.key).toBe(
      'people.result.enrolled',
    );
  });

  it('should only ask for the end of a part-time contract', () => {
    const member: StaffMember = {
      ...name,
      personId: 1,
      email: null,
      contractState: 'ACTIVE',
      contractType: 'VACATAIRE',
      contractEndDate: null,
    };
    expect(staffRow(member).cells[1]).toEqual({ kind: 'key', value: 'people.toComplete' });
    expect(staffRow({ ...member, contractType: 'PERMANENT' }).cells[1]).toBeNull();
  });
});
