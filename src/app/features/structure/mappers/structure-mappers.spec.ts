import { toPage } from '@core/http/mappers/page-mapper';
import { InvalidResponseError } from '@core/http/services/response-reader';
import { toBuilding, toPlacement, toSchoolClass, toSite, toSpecialty } from './structure-mappers';

describe('structure mappers', () => {
  const x1 = { id: 1, name: 'X1', archivedAt: null, level: 1, cycle: 1, hasSpecialties: false };

  it('should read a class without what the app does not use', () => {
    expect(toSchoolClass({ ...x1, departmentId: 1 })).toEqual({
      id: 1,
      name: 'X1',
      deleted: false,
      level: 1,
      cycle: 1,
      hasSpecialties: false,
    });
  });

  it('should call an archived item deleted', () => {
    const site = { id: 1, name: 'Douala', timeZone: 'Africa/Douala' };
    expect(toSite({ ...site, archivedAt: '2026-12-30T10:00:00Z' }).deleted).toBe(true);
    expect(toSite({ ...site, archivedAt: null }).deleted).toBe(false);
  });

  it('should refuse an answer with a missing or wrong field', () => {
    expect(() => toBuilding({ id: 1, name: 'A', archivedAt: null })).toThrow(InvalidResponseError);
    expect(() => toSpecialty({ id: 1, name: 'A', archivedAt: null })).toThrow(InvalidResponseError);
    expect(() => toPlacement({ id: '1' })).toThrow(InvalidResponseError);
    expect(() => toSchoolClass({ ...x1, level: '1' })).toThrow(InvalidResponseError);
  });

  it('should read a page with its total', () => {
    const read = toPage(toSchoolClass);
    expect(read({ items: [x1], page: 0, size: 100, total: 130 })).toMatchObject({
      items: [{ name: 'X1' }],
      total: 130,
    });
    expect(() => read([x1])).toThrow(InvalidResponseError);
  });
});
