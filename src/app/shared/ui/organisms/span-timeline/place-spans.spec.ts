import { placeSpans } from './place-spans';

describe('placeSpans', () => {
  const span = { id: 1, label: '', start: '2025-01-01', end: '2025-12-31' };

  it('should put a span and today on the same line, in order', () => {
    const placed = placeSpans([span], '2026-12-30');
    const [first] = placed.spans;
    expect(first?.left).toBeGreaterThan(0);
    expect((first?.left ?? 0) + (first?.width ?? 0)).toBeLessThan(placed.today);
    expect(placed.today).toBeLessThan(100);
    expect(placed.years.map((year) => year.name)).toEqual(['2025', '2026', '2027']);
  });

  it('should reach the edge on the side that is not known', () => {
    const [first] = placeSpans([{ ...span, start: null, end: null }], '2026-12-30').spans;
    expect(first).toMatchObject({ left: 0, width: 100, openStart: true, openEnd: true });
  });

  it('should keep a one-day span visible, and never write too many years', () => {
    const placed = placeSpans(
      [span, { ...span, start: '1990-01-01', end: '1990-01-01' }],
      '2026-12-30',
    );
    expect(placed.spans[1]?.width).toBeGreaterThanOrEqual(1);
    expect(placed.years.length).toBeLessThanOrEqual(8);
  });
});
