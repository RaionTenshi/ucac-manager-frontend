import { internalUrl } from './internal-url';

describe('internalUrl', () => {
  const origin = 'http://localhost:4200';

  it('should keep a page of the app', () => {
    expect(internalUrl('/structure?year=12', origin)).toBe(
      'http://localhost:4200/structure?year=12',
    );
  });

  it('should go home instead of leaving the app', () => {
    for (const path of [
      'https://evil.test',
      '//evil.test/structure',
      '/\\evil.test',
      'javascript:alert(1)',
      'http://[',
    ]) {
      expect(internalUrl(path, origin), path).toBe('http://localhost:4200/');
    }
  });
});
