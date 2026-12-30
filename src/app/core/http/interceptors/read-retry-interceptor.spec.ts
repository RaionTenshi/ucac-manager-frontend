import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { readRetryInterceptor } from './read-retry-interceptor';

describe('readRetryInterceptor', () => {
  let http: HttpClient;
  let server: HttpTestingController;

  const down = { status: 503, statusText: 'Service Unavailable' };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([readRetryInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    server.verify();
    vi.useRealTimers();
  });

  it('should read again after a short failure', () => {
    const received = vi.fn();
    http.get('/sites').subscribe(received);
    server.expectOne('/sites').flush('', down);
    server.expectNone('/sites');
    vi.advanceTimersByTime(500);
    server.expectOne('/sites').flush(['Douala']);
    expect(received).toHaveBeenCalledWith(['Douala']);
  });

  it('should give up after two more tries', () => {
    const failed = vi.fn();
    http.get('/sites').subscribe({ error: failed });
    for (const wait of [0, 500, 1000]) {
      vi.advanceTimersByTime(wait);
      server.expectOne('/sites').error(new ProgressEvent('error'));
    }
    vi.advanceTimersByTime(10_000);
    expect(failed).toHaveBeenCalledTimes(1);
  });

  it('should not read again after a refusal', () => {
    const failed = vi.fn();
    http.get('/sites').subscribe({ error: failed });
    server.expectOne('/sites').flush('', { status: 403, statusText: 'Forbidden' });
    vi.advanceTimersByTime(10_000);
    expect(failed).toHaveBeenCalledTimes(1);
  });

  it('should never repeat a write', () => {
    const failed = vi.fn();
    http.post('/sites', {}).subscribe({ error: failed });
    server.expectOne('/sites').flush('', down);
    vi.advanceTimersByTime(10_000);
    expect(failed).toHaveBeenCalledTimes(1);
  });
});
