import { layoutFlow } from './flow-layout';

/** Les nombres du chemin : où le ruban commence, et où il finit. */
function thicknessOf(path: string): number {
  const [, top] = /^M0 ([\d.]+)/.exec(path) ?? [];
  const [, bottom] = /([\d.]+)H0Z$/.exec(path) ?? [];
  return Number(bottom) - Number(top);
}

describe('layoutFlow', () => {
  it('should draw bands in proportion to their count', () => {
    const { bands, height } = layoutFlow([60, 20, 0]);
    expect(height).toBe(300);
    expect(bands.map((band) => band.index)).toEqual([0, 1]);
    const [large, small] = bands.map((band) => thicknessOf(band.path));
    expect(large).toBeCloseTo((small ?? 0) * 3);
  });

  it('should give a full band to a branch that has everyone, centered on its row', () => {
    const [band] = layoutFlow([0, 5]).bands;
    expect(band?.path).toContain('100 110V190');
  });

  it('should draw nothing without anybody, instead of dividing by zero', () => {
    expect(layoutFlow([0, 0]).bands).toEqual([]);
    expect(layoutFlow([])).toEqual({ height: 0, bands: [] });
  });
});
