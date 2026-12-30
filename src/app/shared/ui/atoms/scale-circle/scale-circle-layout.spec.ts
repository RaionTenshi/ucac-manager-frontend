import { layoutScaleCircle } from './scale-circle-layout';

describe('layoutScaleCircle', () => {
  it('should draw the circle and the bar at the same scale', () => {
    // 50 m de rayon : 110 m avec la marge, donc un dessin large de 200 m.
    expect(layoutScaleCircle(50)).toEqual({ radius: 25, barMeters: 50, barPercent: 25 });
  });

  it('should make circles of one group comparable', () => {
    const small = layoutScaleCircle(20, 80);
    const large = layoutScaleCircle(80, 80);
    expect(large.radius / small.radius).toBeCloseTo(4);
    expect(small.barMeters).toBe(large.barMeters);
  });

  it('should always fit in the drawing, whatever the radius', () => {
    for (const radius of [0.5, 1, 9, 10, 45, 46, 99, 454, 455, 5000]) {
      const layout = layoutScaleCircle(radius);
      expect(layout.radius, `${radius} m`).toBeGreaterThan(0);
      expect(layout.radius, `${radius} m`).toBeLessThan(50);
      expect(layout.barPercent, `${radius} m`).toBeLessThanOrEqual(40);
    }
  });

  it('should still fit when the largest radius given is too small', () => {
    expect(layoutScaleCircle(300, 10).radius).toBeLessThan(50);
  });

  it('should draw no circle while the radius is empty or wrong', () => {
    for (const radius of [0, -5, Number.NaN]) {
      expect(layoutScaleCircle(radius).radius).toBe(0);
      expect(layoutScaleCircle(radius).barMeters).toBeGreaterThan(0);
    }
  });
});
