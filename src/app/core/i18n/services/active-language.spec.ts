import { TestBed } from '@angular/core/testing';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { defer, Observable, of, Subject, throwError } from 'rxjs';
import { ActiveLanguage } from './active-language';

/** Ce que répond le faux chargement des textes. Chaque test peut le changer. */
let answer: (language: string) => Observable<Translation>;

class FakeLoader implements TranslocoLoader {
  getTranslation(language: string): Observable<Translation> {
    // Comme HttpClient : chaque essai refait la demande.
    return defer(() => answer(language));
  }
}

describe('ActiveLanguage', () => {
  let activeLanguage: ActiveLanguage;

  function browserPrefers(...languages: string[]): void {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);
  }

  beforeEach(() => {
    answer = (language) => of({ hello: language });
    vi.spyOn(console, 'error').mockReturnValue();
    TestBed.configureTestingModule({
      providers: [
        provideTransloco({
          config: { availableLangs: ['fr', 'en'], defaultLang: 'fr', failedRetries: 0 },
          loader: FakeLoader,
        }),
      ],
    });
    activeLanguage = TestBed.inject(ActiveLanguage);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.documentElement.lang = '';
  });

  it('should start in the first browser language that the app knows', async () => {
    browserPrefers('de-DE', 'en-US', 'fr-FR');
    await activeLanguage.start();
    expect(activeLanguage.current()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('should start in French when the browser asks for another language', async () => {
    browserPrefers('de-DE');
    await activeLanguage.start();
    expect(activeLanguage.current()).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('should still start when the texts cannot be loaded', async () => {
    browserPrefers('en');
    answer = () => throwError(() => new Error('hors ligne'));
    await expect(activeLanguage.start()).resolves.toBeUndefined();
    expect(activeLanguage.current()).toBe('en');
  });

  it('should still start when the texts never arrive', async () => {
    vi.useFakeTimers();
    browserPrefers('en');
    answer = () => new Subject<Translation>();
    const started = activeLanguage.start();
    await vi.advanceTimersByTimeAsync(5000);
    await expect(started).resolves.toBeUndefined();
  });

  it('should change the language and the lang attribute of the page', async () => {
    await activeLanguage.change('en');
    expect(activeLanguage.current()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('should keep the present language when the change fails, and allow another try', async () => {
    browserPrefers('fr');
    await activeLanguage.start();
    answer = () => throwError(() => new Error('hors ligne'));
    await expect(activeLanguage.change('en')).rejects.toThrow();
    expect(activeLanguage.current()).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');

    answer = (language) => of({ hello: language });
    await activeLanguage.change('en');
    expect(activeLanguage.current()).toBe('en');
  });

  it('should keep the last choice when an earlier one finishes loading after it', async () => {
    const english = new Subject<Translation>();
    answer = (language) => (language === 'en' ? english : of({ hello: language }));
    const slow = activeLanguage.change('en');
    await activeLanguage.change('fr');
    english.next({ hello: 'en' });
    english.complete();
    await slow;
    expect(activeLanguage.current()).toBe('fr');
  });
});
