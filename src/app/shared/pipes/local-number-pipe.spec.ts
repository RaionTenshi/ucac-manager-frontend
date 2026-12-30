import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { LocalNumberPipe } from './local-number-pipe';

@Component({ imports: [LocalNumberPipe], template: `{{ 1250.5 | localNumber }}` })
class TestHost {}

describe('LocalNumberPipe', () => {
  let pipe: LocalNumberPipe;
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
    pipe = TestBed.runInInjectionContext(() => new LocalNumberPipe());
  });

  /** Le français sépare les milliers avec une espace spéciale, qui ne se coupe pas. */
  function withPlainSpaces(text: string | null): string | undefined {
    return text?.replace(/\s/g, ' ');
  }

  it('should follow a language change on screen', async () => {
    const fixture = TestBed.createComponent(TestHost);
    const element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    expect(withPlainSpaces(element.textContent)).toBe('1 250,5');
    transloco.setActiveLang('en');
    await fixture.whenStable();
    expect(element.textContent).toBe('1,250.5');
  });

  it('should round to the number of decimals asked for', () => {
    expect(pipe.transform(3.14159)).toBe('3,14');
    expect(pipe.transform(3.14159, 0)).toBe('3');
  });

  it('should write zero, but nothing for a missing number', () => {
    expect(pipe.transform(0)).toBe('0');
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform(Number.NaN)).toBe('');
  });
});
