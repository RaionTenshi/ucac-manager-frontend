import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ActiveLanguage } from '@core/i18n/services/active-language';
import { Language } from '@shared/models/language';
import { CurrentAccount } from './current-account';
import { LoginSession, LoginStatus } from './login-session';

const ME = {
  accountId: 1,
  personId: 2,
  firstName: 'Prénom',
  lastName: null,
  email: null,
  language: 'en',
  situations: ['STAFF'],
  administrator: false,
  permissions: [
    { permission: 'REFERENTIEL.VOIR', scope: 'SCHOOL', targetId: null },
    { permission: 'REFERENTIEL.MODIFIER', scope: 'DEPARTMENT', targetId: 1 },
  ],
};

describe('CurrentAccount', () => {
  const login = signal<LoginStatus>('starting');
  const language = signal<Language>('fr');
  const change = vi.fn<(language: Language) => Promise<void>>();
  let account: CurrentAccount;
  let server: HttpTestingController;

  async function settle(): Promise<void> {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  async function answer(body: object, status = 200): Promise<void> {
    server.expectOne('/api/me').flush(body, { status, statusText: String(status) });
    await settle();
  }

  async function connect(): Promise<void> {
    login.set('connected');
    await settle();
  }

  beforeEach(() => {
    login.set('starting');
    language.set('fr');
    change.mockReset().mockImplementation((chosen) => {
      language.set(chosen);
      return Promise.resolve();
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
        { provide: LoginSession, useValue: { status: login } },
        { provide: ActiveLanguage, useValue: { current: language, change } },
      ],
    });
    account = TestBed.inject(CurrentAccount);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('should ask the API who the user is only once logged in', async () => {
    await settle();
    expect(account.status()).toBe('loading');
    login.set('disconnected');
    await settle();
    expect(account.status()).toBe('anonymous');
    login.set('unreachable');
    await settle();
    expect(account.status()).toBe('unreachable');

    await connect();
    expect(account.status()).toBe('loading');
    await answer(ME);
    expect(account.status()).toBe('ready');
    expect(account.user()?.firstName).toBe('Prénom');
  });

  it('should give the rights, with and without the right scope', async () => {
    expect(account.has('REFERENTIEL.VOIR')).toBe(false);
    await connect();
    await answer(ME);
    expect(account.has('REFERENTIEL.MODIFIER')).toBe(true);
    expect(account.has('REFERENTIEL.CREER')).toBe(false);
    expect(account.can('REFERENTIEL.VOIR', {})).toBe(true);
    expect(account.can('REFERENTIEL.MODIFIER', {})).toBe(false);
    expect(account.can('REFERENTIEL.MODIFIER', { departmentId: 1 })).toBe(true);
    expect(account.can('REFERENTIEL.MODIFIER', { departmentId: 2 })).toBe(false);
  });

  it('should forget the user and the rights when the session ends', async () => {
    await connect();
    await answer(ME);
    login.set('disconnected');
    await settle();
    expect(account.user()).toBeNull();
    expect(account.has('REFERENTIEL.VOIR')).toBe(false);
  });

  it('should tell an inactive account from a failure', async () => {
    await connect();
    await answer({ code: 'ACCOUNT_DISABLED', message: 'Compte non actif.' }, 403);
    expect(account.status()).toBe('disabled');
    expect(account.failure()?.message).toBe('Compte non actif.');
  });

  it('should fail on an answer that has not the expected shape, then try again', async () => {
    await connect();
    await answer({ ...ME, permissions: [{ permission: 'X', scope: 'PLANET' }] });
    expect(account.status()).toBe('failed');
    account.reload();
    await settle();
    await answer(ME);
    expect(account.status()).toBe('ready');
  });

  it('should take the language of the account at login, then leave the choice to the user', async () => {
    await connect();
    await answer(ME);
    expect(change).toHaveBeenCalledWith('en');
    language.set('fr');
    account.reload();
    await settle();
    await answer(ME);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('should save the language in the account', () => {
    const saved = vi.fn();
    account.saveLanguage('fr').subscribe(saved);
    const call = server.expectOne('/api/me/language');
    expect(call.request.method).toBe('PUT');
    expect(call.request.body).toEqual({ language: 'fr' });
    call.flush(ME);
    expect(saved).toHaveBeenCalledTimes(1);
  });
});
