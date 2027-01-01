import { convertToParamMap } from '@angular/router';
import { readActivityListAddress } from './activity-list-address';

describe('readActivityListAddress', () => {
  it('should read the filters, and ignore what is not a number', () => {
    const params = { query: ' anglais ', year: '3', class: 'x', type: '-1', page: '2' };
    expect(readActivityListAddress(convertToParamMap(params))).toEqual({
      query: 'anglais',
      yearId: 3,
      placementId: null,
      typeId: null,
      page: 1,
    });
  });
});
