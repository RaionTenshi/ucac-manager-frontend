import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActiveLanguage } from '@core/i18n/services/active-language';
import { KEYCLOAK_CLIENT } from './keycloak-client';
import { LoginSession, SessionExpiredError } from './login-session';

describe('LoginSession', () => {
  const keycloak = {
    init: vi.fn<() => Promise<boolean>>(),
    login: vi.fn<(options: object) => Promise<void>>(),
    logout: vi.fn<(options: object) => Promise<void>>(),
    updateToken: vi.fn<(seconds: number) => Promise<boolean>>(),
    token: undefined as string | undefined,
  };
  let session: LoginSession;

  beforeEach(() => {
    vi.spyOn(console, 'error').mockReturnValue();
    keycloak.init.mockReset().mockResolvedValue(true);
    keycloak.login.mockReset().mockResolvedValue();
    keycloak.logout.mockReset().mockResolvedValue();
    keycloak.updateToken.mockReset().mockResolvedValue(false);
    keycloak.token = 'jeton';
    TestBed.configureTestingModule({
      providers: [
        { provide: KEYCLOAK_CLIENT, useValue: keycloak },
        { provide: ActiveLanguage, useValue: { current: signal('en') } },
      ],
    });
    session = TestBed.inject(LoginSession);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should find a login that already exists, or not', async () => {
    expect(session.status()).toBe('starting');
    await session.start();
    expect(session.status()).toBe('connected');
  });

  it('should start disconnected without a login', async () => {
    keycloak.init.mockResolvedValue(false);
    await session.start();
    expect(session.status()).toBe('disconnected');
  });

  it('should start even when Keycloak fails', async () => {
    keycloak.init.mockRejectedValue(new Error('panne'));
    await expect(session.start()).resolves.toBeUndefined();
    expect(session.status()).toBe('unreachable');
  });

  it('should start even when Keycloak never answers, and accept a late answer', async () => {
    vi.useFakeTimers();
    let answer: (connected: boolean) => void = () => undefined;
    keycloak.init.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const started = session.start();
    await vi.advanceTimersByTimeAsync(6000);
    await started;
    expect(session.status()).toBe('unreachable');
    answer(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(session.status()).toBe('connected');
  });

  it('should come back to the page asked for, in the language of the app', async () => {
    await session.login('/structure');
    expect(keycloak.login).toHaveBeenCalledWith({
      redirectUri: `${location.origin}/structure`,
      locale: 'en',
    });
  });

  it('should give a fresh token', async () => {
    await expect(session.freshToken()).resolves.toBe('jeton');
    expect(keycloak.updateToken).toHaveBeenCalledWith(30);
  });

  it('should open the login page when the session is over', async () => {
    await session.start();
    const refused = Object.assign(new Error('refus'), {
      response: new Response(null, { status: 400 }),
    });
    keycloak.updateToken.mockRejectedValue(refused);
    await expect(session.freshToken()).rejects.toBeInstanceOf(SessionExpiredError);
    expect(keycloak.login).toHaveBeenCalledTimes(1);
    expect(session.status()).toBe('disconnected');
  });

  it('should keep the session when only the network is lost', async () => {
    await session.start();
    keycloak.updateToken.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(session.freshToken()).rejects.toBeInstanceOf(TypeError);
    expect(keycloak.login).not.toHaveBeenCalled();
    expect(session.status()).toBe('connected');
  });

  it('should not open the login page by itself when the API refuses the token', async () => {
    await session.start();
    session.forget();
    expect(session.status()).toBe('disconnected');
    expect(keycloak.login).not.toHaveBeenCalled();
  });
});
