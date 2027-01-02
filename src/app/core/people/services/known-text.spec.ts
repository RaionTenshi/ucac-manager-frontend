import { knownName, knownText } from './known-text';

describe('known text', () => {
  it('should ignore the words that stand for a missing value', () => {
    for (const one of ['nonrenseigne', 'Non-renseigné', 'NON RENSEIGNÉ', '  ', '', null]) {
      expect(knownText(one)).toBeNull();
    }
  });

  it('should keep a real value', () => {
    expect(knownText(' Abdoul ')).toBe('Abdoul');
    expect(knownText('Nonga')).toBe('Nonga');
  });

  it('should remove the missing parts of a full name', () => {
    expect(knownName('ESSOMBA nonrenseigne')).toBe('ESSOMBA');
    expect(knownName('Non renseigné Essomba')).toBe('Essomba');
    expect(knownName('null Essomba')).toBe('Essomba');
    expect(knownName('null null')).toBe('');
    expect(knownName('Paul  Essomba')).toBe('Paul Essomba');
    expect(knownName('Nullens Paul')).toBe('Nullens Paul');
  });
});
