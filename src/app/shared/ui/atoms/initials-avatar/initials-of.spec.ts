import { initialsOf } from './initials-of';

describe('initialsOf', () => {
  it('should take the first and the last word', () => {
    expect(initialsOf('Marie Claire Ngo')).toBe('MN');
  });

  it('should accept one word, extra spaces and accents', () => {
    expect(initialsOf('franck')).toBe('F');
    expect(initialsOf('  élodie   mbarga ')).toBe('ÉM');
  });

  it('should give nothing for an empty name', () => {
    expect(initialsOf('   ')).toBe('');
  });
});
