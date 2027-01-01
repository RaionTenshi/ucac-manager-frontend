import { convertToParamMap } from '@angular/router';
import { readCatalogueAddress } from './catalogue-address';

describe('readCatalogueAddress', () => {
  const read = (params: Record<string, string>) => readCatalogueAddress(convertToParamMap(params));

  it('should open the units by default', () => {
    expect(readCatalogueAddress(undefined)).toEqual({
      view: 'units',
      query: '',
      missing: false,
      page: 0,
    });
  });

  it('should ignore what makes no sense', () => {
    expect(read({ view: 'other', page: '-3', credits: 'missing' })).toMatchObject({
      view: 'units',
      page: 0,
      missing: false,
    });
  });

  it('should reopen the list of the missing credits', () => {
    expect(read({ view: 'modules', credits: 'missing', page: '2' })).toMatchObject({
      view: 'modules',
      missing: true,
      page: 1,
    });
  });
});
