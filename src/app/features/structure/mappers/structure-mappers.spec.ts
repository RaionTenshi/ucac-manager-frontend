import { InvalidResponseError } from '@core/http/services/response-reader';
import { toBuilding, toSpecialty } from './structure-mappers';

describe('structure mappers', () => {
  const named = { id: 1, name: 'A', archivedAt: null };

  it('should read a building and a specialty', () => {
    const place = { latitude: 4.05, longitude: 9.76, signingRadiusMeters: 40 };
    expect(toBuilding({ ...named, ...place })).toEqual({
      id: 1,
      name: 'A',
      deleted: false,
      ...place,
    });
    expect(toSpecialty({ ...named, acronym: 'IN' })).toMatchObject({ acronym: 'IN' });
  });

  it('should refuse an answer with a missing field', () => {
    expect(() => toBuilding(named)).toThrow(InvalidResponseError);
    expect(() => toSpecialty(named)).toThrow(InvalidResponseError);
  });
});
