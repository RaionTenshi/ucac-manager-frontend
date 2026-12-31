import { addressOf, filtersFrom } from './directory-filters';

describe('directory filters', () => {
  const all = ['students', 'staff', 'everyone'] as const;

  it('should come back the same after a trip through the address', () => {
    const filters = filtersFrom(
      { view: 'staff', state: 'ACTIVE', type: 'VACATAIRE', page: '3' },
      all,
    );
    expect(filters).toMatchObject({ view: 'staff', contractState: 'ACTIVE', page: 2 });
    const address = Object.entries(addressOf(filters)).filter(([, value]) => value !== null);
    expect(filtersFrom(Object.fromEntries(address) as Record<string, string>, all)).toEqual(
      filters,
    );
  });

  it('should ignore what is unknown, and what belongs to another list', () => {
    expect(filtersFrom({ view: 'x', state: 'ACTIVE', promotion: '-1', page: '0' }, all)).toEqual({
      view: 'students',
      presence: null,
      promotionId: null,
      contractState: null,
      contractType: null,
      page: 0,
    });
  });

  it('should keep former students in the address, for students only', () => {
    expect(filtersFrom({ presence: 'former' }, all).presence).toBe('former');
    expect(filtersFrom({ view: 'staff', presence: 'former' }, all).presence).toBeNull();
  });

  it('should not open a list without the right to see it', () => {
    expect(filtersFrom({ view: 'staff' }, ['students']).view).toBe('students');
  });
});
