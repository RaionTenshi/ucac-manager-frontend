import { compareLists } from './compared-items';

describe('compareLists', () => {
  const item = (id: number) => ({ id, label: `M${id}` });

  it('should mark what only one side has', () => {
    const { before, after } = compareLists([item(1), item(2)], [item(2), item(3)]);
    expect(before.map((one) => one.changed)).toEqual([true, false]);
    expect(after.map((one) => one.changed)).toEqual([false, true]);
  });

  it('should mark nothing when both sides are the same', () => {
    const { before, after } = compareLists([item(1)], [item(1)]);
    expect([...before, ...after].some((one) => one.changed)).toBe(false);
  });
});
