import { UrlSegment } from '@angular/router';
import { numericIdsGuard, toRouteId } from './route-id';

describe('route ids', () => {
  it('should read a number, and nothing else', () => {
    expect(toRouteId('42')).toBe(42);
    for (const value of ['0', '-1', '1.5', 'abc', '', '1e3', undefined, 42]) {
      expect(toRouteId(value)).toBeUndefined();
    }
  });

  it('should refuse an address whose number is not one', () => {
    const route = { path: 'departments/:departmentId/promotions/:promotionId' };
    const match = (address: string) =>
      numericIdsGuard(
        route,
        address.split('/').map((part) => new UrlSegment(part, {})),
        {} as never,
      );
    expect(match('departments/1/promotions/7')).toBe(true);
    expect(match('departments/1/promotions/x')).toBe(false);
  });
});
