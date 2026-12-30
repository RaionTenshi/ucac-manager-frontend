import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { AccountStatus, CurrentAccount } from '@core/auth/services/current-account';
import { ApiFailure } from '@core/http/models/api-failure';
import { AppUpdate, UpdateState } from '@core/pwa/services/app-update';
import { NetworkStatus } from '@core/pwa/services/network-status';
import fr from '../../public/i18n/fr.json';
import { App } from './app';

@Component({ template: '<h1>Page de test</h1>' })
class TestPage {}

describe('App', () => {
  const status = signal<AccountStatus>('ready');
  const failure = signal<ApiFailure | null>(null);
  const online = signal(true);
  const updateState = signal<UpdateState>('none');
  const reloadAccount = vi.fn();
  const reloadApp = vi.fn();
  let fixture: ComponentFixture<App>;
  let element: HTMLElement;

  function button(text: string): HTMLButtonElement | undefined {
    return [...element.querySelectorAll('button')].find((one) => one.textContent.trim() === text);
  }

  beforeEach(async () => {
    status.set('ready');
    failure.set(null);
    online.set(true);
    updateState.set('none');
    reloadAccount.mockReset();
    reloadApp.mockReset();
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
          preloadLangs: true,
        }),
      ],
      providers: [
        provideRouter([
          { path: 'structure', component: TestPage },
          { path: 'welcome', component: TestPage },
        ]),
        { provide: CurrentAccount, useValue: { status, failure, reload: reloadAccount } },
        { provide: NetworkStatus, useValue: { online } },
        { provide: AppUpdate, useValue: { state: updateState, reload: reloadApp } },
      ],
    });
    fixture = TestBed.createComponent(App);
    element = fixture.nativeElement as HTMLElement;
    await TestBed.inject(Router).navigateByUrl('/structure');
    await fixture.whenStable();
  });

  it('should show the page of the current route', () => {
    expect(element.querySelector('h1')?.textContent).toBe('Page de test');
  });

  it('should say when the device is offline', async () => {
    expect(element.textContent).not.toContain(fr.offline.banner);
    online.set(false);
    await fixture.whenStable();
    expect(element.textContent).toContain(fr.offline.banner);
  });

  it('should only reload for a new version when the user asks', async () => {
    updateState.set('ready');
    await fixture.whenStable();
    expect(reloadApp).not.toHaveBeenCalled();
    button(fr.update.reload)?.click();
    expect(reloadApp).toHaveBeenCalledTimes(1);
  });

  it('should show the message of the server when the account cannot be read', async () => {
    status.set('failed');
    failure.set({
      code: 'INTERNAL_ERROR',
      message: 'Le serveur a un problème.',
      fallbackKey: 'errors.unexpected',
      requirement: null,
      details: [],
    });
    await fixture.whenStable();
    expect(element.textContent).toContain('Le serveur a un problème.');
    button(fr.common.retry)?.click();
    expect(reloadAccount).toHaveBeenCalledTimes(1);
  });

  it('should explain that nothing can start offline', async () => {
    status.set('unreachable');
    await fixture.whenStable();
    expect(element.textContent).toContain(fr.account.unreachable);
    online.set(false);
    await fixture.whenStable();
    expect(element.textContent).toContain(fr.offline.start);
  });

  it('should leave the private page when the session ends, and remember it', async () => {
    status.set('anonymous');
    await fixture.whenStable();
    const router = TestBed.inject(Router);
    expect(router.url.startsWith('/welcome')).toBe(true);
    expect(router.parseUrl(router.url).queryParams).toEqual({ returnUrl: '/structure' });
  });
});
