import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { LanguageChoice } from '@core/auth/services/language-choice';
import { LoginSession } from '@core/auth/services/login-session';
import { NetworkStatus } from '@core/pwa/services/network-status';
import fr from '../../../../../../public/i18n/fr.json';
import { Welcome } from './welcome';

describe('Welcome', () => {
  const online = signal(true);
  const login = vi.fn<(path: string) => Promise<void>>();
  const choose = vi.fn();
  let fixture: ComponentFixture<Welcome>;

  function button(text: string): HTMLButtonElement | undefined {
    const element = fixture.nativeElement as HTMLElement;
    return [...element.querySelectorAll('button')].find((one) => one.textContent.trim() === text);
  }

  beforeEach(async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    online.set(true);
    login.mockReset().mockResolvedValue();
    choose.mockReset();
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
          preloadLangs: true,
        }),
      ],
      providers: [
        { provide: LoginSession, useValue: { login } },
        { provide: NetworkStatus, useValue: { online } },
        {
          provide: LanguageChoice,
          useValue: { current: signal('fr'), problem: signal(null), choose },
        },
      ],
    });
    fixture = TestBed.createComponent(Welcome);
    await fixture.whenStable();
  });

  afterEach(() => vi.restoreAllMocks());

  it('should come back to the page asked for, or to the home page', async () => {
    button(fr.account.login)?.click();
    expect(login).toHaveBeenLastCalledWith('/');
    await fixture.whenStable();
  });

  it('should use the address asked for, and open the login page only once', async () => {
    fixture.componentRef.setInput('returnUrl', '/structure');
    await fixture.whenStable();
    button(fr.account.login)?.click();
    await fixture.whenStable();
    button(fr.account.login)?.click();
    expect(login.mock.calls).toEqual([['/structure']]);
  });

  it('should let the user try again when the login page does not open', async () => {
    login.mockRejectedValue(new Error('panne'));
    button(fr.account.login)?.click();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(fr.account.unreachable);
    expect(button(fr.account.login)?.disabled).toBe(false);
  });

  it('should block the login offline', async () => {
    online.set(false);
    await fixture.whenStable();
    expect(button(fr.account.login)?.disabled).toBe(true);
  });

  it('should change the language before the login', () => {
    button('English')?.click();
    expect(choose).toHaveBeenCalledWith('en');
  });
});
