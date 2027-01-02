import { toOwnMonth } from './own-month-mapper';

const page = (items: readonly object[]) => ({ items, page: 0, size: 100, total: items.length });

describe('toOwnMonth', () => {
  it('should add up the activities', () => {
    const lines = [
      { planned: 4, done: 1.1 },
      { planned: 2, done: 2.2 },
    ];
    expect(toOwnMonth(page(lines))).toEqual({ planned: 6, done: 3.3 });
    expect(toOwnMonth(page([]))).toEqual({ planned: 0, done: 0 });
  });

  it('should refuse a wrong answer', () => {
    expect(() => toOwnMonth(page([{ planned: 'x', done: 0 }]))).toThrow();
  });
});
