import { layoutRings } from './ring-layout';

describe('layoutRings', () => {
  const ring = (value: number) => ({ label: 'A', valueText: String(value), value });

  it('should fill each ring by its share, and never more than full', () => {
    const rings = layoutRings([ring(10), ring(50)], 40);
    expect(rings.map((one) => one.percent)).toEqual([25, 100]);
    expect(rings[0]?.radius).toBeGreaterThan(rings[1]?.radius ?? 0);
  });

  it('should stay empty without a maximum', () => {
    expect(layoutRings([ring(10)], 0)[0]?.percent).toBe(0);
  });
});
