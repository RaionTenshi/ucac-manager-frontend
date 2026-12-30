import { FamilyLink } from '../models/family';
import { availableKinds, familyOrder, replacementsFor } from './family-rules';

describe('family rules', () => {
  const name = { firstName: 'A', lastName: 'B' };
  const father: FamilyLink = {
    ...name,
    personId: 1,
    kind: 'FATHER',
    mainContact: true,
    active: true,
  };
  const guardian: FamilyLink = { ...father, personId: 2, kind: 'GUARDIAN', mainContact: false };
  const formerMother: FamilyLink = { ...guardian, personId: 3, kind: 'MOTHER', active: false };

  it('should not offer a second father, but always a guardian', () => {
    expect(availableKinds([father, guardian])).toEqual(['MOTHER', 'GUARDIAN']);
    expect(availableKinds([formerMother])).toContain('MOTHER');
    expect(availableKinds([father], father.personId)).toContain('FATHER');
  });

  it('should ask for a new main contact only when the present one leaves', () => {
    expect(replacementsFor(father, [father, guardian, formerMother])).toEqual([guardian]);
    expect(replacementsFor(guardian, [father, guardian])).toEqual([]);
    expect(replacementsFor(father, [father])).toEqual([]);
  });

  it('should show the main contact first and the past last', () => {
    expect(familyOrder([formerMother, guardian, father]).map((one) => one.personId)).toEqual([
      1, 2, 3,
    ]);
  });
});
