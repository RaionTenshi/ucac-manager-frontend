import { pageFrom, pageTo, wholeNumber } from './address-number';

describe('address number', () => {
  it('should only read a whole number that is big enough', () => {
    expect(wholeNumber('4', 1)).toBe(4);
    for (const text of ['0', '-1', '1.5', 'abc', '', undefined]) {
      expect(wholeNumber(text, 1)).toBeNull();
    }
  });

  it('should count pages from 1 in the address', () => {
    expect([pageFrom(undefined), pageFrom('1'), pageFrom('3'), pageFrom('x')]).toEqual([
      0, 0, 2, 0,
    ]);
    expect([pageTo(0), pageTo(2)]).toEqual([null, '3']);
  });
});
