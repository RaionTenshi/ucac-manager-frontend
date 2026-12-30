import { matchingOptions, mergeChoice } from './search-options';

describe('search options', () => {
  const options = [
    { id: 1, label: 'Équato-guinéenne' },
    { id: 2, label: 'Guinéenne' },
    { id: 3, label: 'Béninoise' },
  ];

  it('should ignore accents and capitals, and put the best first', () => {
    expect(matchingOptions(options, 'guineenne').map((one) => one.id)).toEqual([2, 1]);
    expect(matchingOptions(options, ' BENIN').map((one) => one.id)).toEqual([3]);
    expect(matchingOptions(options, '')).toHaveLength(3);
  });

  it('should keep the choices that the search hides', () => {
    expect(mergeChoice([3, 2], [{ id: 2, label: '' }], [])).toEqual([3]);
    expect(mergeChoice([3], [{ id: 2, label: '' }], [2])).toEqual([3, 2]);
  });
});
