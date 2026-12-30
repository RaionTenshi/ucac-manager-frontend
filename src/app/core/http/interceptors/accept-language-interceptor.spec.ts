import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ActiveLanguage } from '@core/i18n/services/active-language';
import { Language } from '@shared/models/language';
import { acceptLanguageInterceptor } from './accept-language-interceptor';

describe('acceptLanguageInterceptor', () => {
  const language = signal<Language>('fr');
  let http: HttpClient;
  let server: HttpTestingController;

  function headerSentTo(url: string): string | null {
    http.get(url).subscribe();
    const call = server.expectOne(url);
    call.flush({});
    return call.request.headers.get('Accept-Language');
  }

  beforeEach(() => {
    language.set('fr');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([acceptLanguageInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'https://api.test/api/v1' },
        { provide: ActiveLanguage, useValue: { current: language } },
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('should send the present language to our API, also after a change', () => {
    expect(headerSentTo('https://api.test/api/v1/sites')).toBe('fr');
    language.set('en');
    expect(headerSentTo('https://api.test/api/v1/sites')).toBe('en');
  });

  it('should add nothing to any other address', () => {
    expect(headerSentTo('/i18n/fr.json')).toBeNull();
    expect(headerSentTo('https://api.test/api/v10/sites')).toBeNull();
    expect(headerSentTo('https://other.test/sites')).toBeNull();
  });
});
