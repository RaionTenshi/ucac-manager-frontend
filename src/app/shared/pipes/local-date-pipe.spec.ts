import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { LocalDatePipe } from './local-date-pipe';

@Component({ imports: [LocalDatePipe], template: `{{ '2026-10-01' | localDate }}` })
class TestHost {}

describe('LocalDatePipe', () => {
  let pipe: LocalDatePipe;
  let transloco: TranslocoService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { fr: {}, en: {} },
          translocoConfig: { availableLangs: ['fr', 'en'], defaultLang: 'fr' },
        }),
      ],
    });
    transloco = TestBed.inject(TranslocoService);
    pipe = TestBed.runInInjectionContext(() => new LocalDatePipe());
  });

  it('should follow a language change on screen', async () => {
    const fixture = TestBed.createComponent(TestHost);
    const element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    expect(element.textContent).toBe('1 octobre 2026');
    transloco.setActiveLang('en');
    await fixture.whenStable();
    expect(element.textContent).toBe('1 October 2026');
  });

  it('should write the short style with the day first', () => {
    expect(pipe.transform('2026-10-01', 'short')).toBe('01/10/2026');
    transloco.setActiveLang('en');
    expect(pipe.transform('2026-10-01', 'short')).toBe('01/10/2026');
  });

  it('should write nothing when there is no valid date', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('bientôt')).toBe('');
    expect(pipe.transform('2026-13-45')).toBe('');
  });
});
