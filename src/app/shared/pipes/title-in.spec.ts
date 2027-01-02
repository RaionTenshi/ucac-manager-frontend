import { titleIn } from './title-in';

describe('titleIn', () => {
  it('should follow the language, and fall back to French', () => {
    expect(titleIn({ title: 'Algèbre', titleEn: 'Algebra' }, 'en')).toBe('Algebra');
    expect(titleIn({ title: 'Algèbre', titleEn: null }, 'en')).toBe('Algèbre');
    expect(titleIn({ title: 'Algèbre', titleEn: 'Algebra' }, 'fr')).toBe('Algèbre');
  });
});
