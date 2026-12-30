import en from '../../../../public/i18n/en.json';
import fr from '../../../../public/i18n/fr.json';

/** Met les textes à plat : { a: { b: 'x' } } devient [['a.b', 'x']]. */
function flatten(value: unknown, path = ''): [string, unknown][] {
  if (typeof value !== 'object' || value === null) {
    return [[path, value]];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, path ? `${path}.${key}` : key),
  );
}

function parametersOf(text: unknown): string[] {
  return [...String(text).matchAll(/{{\s*(\w+)\s*}}/g)].map((match) => match[1] ?? '').sort();
}

describe('translations', () => {
  const french = new Map(flatten(fr));
  const english = new Map(flatten(en));

  it('should have the same keys in French and in English', () => {
    expect([...english.keys()].sort()).toEqual([...french.keys()].sort());
  });

  it('should have no empty text', () => {
    const empty = [...french, ...english].filter(
      ([, text]) => typeof text !== 'string' || text.trim() === '',
    );
    expect(empty).toEqual([]);
  });

  it('should use the same parameters in both languages', () => {
    for (const [key, text] of french) {
      expect(parametersOf(english.get(key)), key).toEqual(parametersOf(text));
    }
  });
});
