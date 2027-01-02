import { heatLevelOf } from './heat-level';

describe('heatLevelOf', () => {
  it('should share the range in five, and keep zero apart', () => {
    expect([0, 1, 20, 21, 80, 81, 100].map((one) => heatLevelOf(one, 100))).toEqual([
      0, 1, 1, 2, 4, 5, 5,
    ]);
  });

  it('should hold with odd values', () => {
    expect([heatLevelOf(150, 100), heatLevelOf(-1, 100), heatLevelOf(3, 0)]).toEqual([5, 0, 0]);
  });
});
