import { accountAddressOf, accountFiltersFrom } from './account-filters';

describe('account filters', () => {
  it('should read the address and write the same one', () => {
    const address = { state: 'INVITED', role: '3', page: '2' };
    expect(accountFiltersFrom(address)).toEqual({ state: 'INVITED', roleId: 3, page: 1 });
    expect(accountAddressOf(accountFiltersFrom(address))).toEqual(address);
  });

  it('should ignore a wrong address', () => {
    const filters = accountFiltersFrom({ state: 'X', role: '-1', page: 'abc' });
    expect(filters).toEqual({ state: null, roleId: null, page: 0 });
    expect(accountAddressOf(filters)).toEqual({ state: null, role: null, page: null });
  });
});
