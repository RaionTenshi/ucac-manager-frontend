import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { LoginSession, LoginStatus, SessionExpiredError } from '../services/login-session';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  const api = 'https://api.test/api/v1';
  const status = signal<LoginStatus>('connected');
  const freshToken = vi.fn<() => Promise<string>>();
  const forget = vi.fn();
  let http: HttpClient;
  let server: HttpTestingController;

  /** Laisse arriver le jeton, qui est donné par une promesse. */
  const tokenReady = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(() => {
    status.set('connected');
    freshToken.mockReset().mockResolvedValue('jeton');
    forget.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: api },
        { provide: LoginSession, useValue: { status, freshToken, forget } },
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('should add the token to a call to our API', async () => {
    http.get(`${api}/me`).subscribe();
    await tokenReady();
    const call = server.expectOne(`${api}/me`);
    expect(call.request.headers.get('Authorization')).toBe('Bearer jeton');
  });

  it('should never give the token to another address', async () => {
    const others = ['/i18n/fr.json', 'https://other.test/', 'https://api.test/api/v1.evil.test/'];
    for (const url of others) {
      http.get(url).subscribe();
      await tokenReady();
      expect(server.expectOne(url).request.headers.has('Authorization'), url).toBe(false);
    }
    expect(freshToken).not.toHaveBeenCalled();
  });

  it('should send no token when nobody is logged in', () => {
    status.set('disconnected');
    http.get(`${api}/me`).subscribe({ error: () => undefined });
    expect(server.expectOne(`${api}/me`).request.headers.has('Authorization')).toBe(false);
  });

  it('should send nothing without a token, and say why', async () => {
    const failed = vi.fn<(error: HttpErrorResponse) => void>();
    freshToken.mockRejectedValueOnce(new SessionExpiredError());
    http.get(`${api}/me`).subscribe({ error: failed });
    freshToken.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    http.get(`${api}/me`).subscribe({ error: failed });
    await tokenReady();
    expect(failed.mock.calls.map(([error]) => error.status)).toEqual([401, 0]);
  });

  it('should forget the session when the API refuses the token, but not for a missing right', async () => {
    http.get(`${api}/me`).subscribe({ error: () => undefined });
    await tokenReady();
    server.expectOne(`${api}/me`).flush('', { status: 403, statusText: 'Forbidden' });
    expect(forget).not.toHaveBeenCalled();

    http.get(`${api}/me`).subscribe({ error: () => undefined });
    await tokenReady();
    server.expectOne(`${api}/me`).flush('', { status: 401, statusText: 'Unauthorized' });
    expect(forget).toHaveBeenCalledTimes(1);
  });
});
