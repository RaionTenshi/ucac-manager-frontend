import { TestBed } from '@angular/core/testing';
import { NetworkStatus } from './network-status';

describe('NetworkStatus', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should follow the network of the device', () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    const network = TestBed.inject(NetworkStatus);
    expect(network.online()).toBe(true);
    onLine.mockReturnValue(false);
    window.dispatchEvent(new Event('offline'));
    expect(network.online()).toBe(false);
    onLine.mockReturnValue(true);
    window.dispatchEvent(new Event('online'));
    expect(network.online()).toBe(true);
  });
});
