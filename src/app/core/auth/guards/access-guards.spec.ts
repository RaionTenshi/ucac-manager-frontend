import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AccountStatus, CurrentAccount } from '../services/current-account';
import {
  activeAccountGuard,
  anonymousGuard,
  disabledAccountGuard,
  permissionGuard,
} from './access-guards';

@Component({ template: '' })
class TestPage {}

describe('access guards', () => {
  const status = signal<AccountStatus>('ready');
  const has = vi.fn<(permission: string) => boolean>();
  let router: Router;

  beforeEach(() => {
    status.set('ready');
    has.mockReset().mockReturnValue(true);
    TestBed.configureTestingModule({
      providers: [
        { provide: CurrentAccount, useValue: { status, has } },
        provideRouter([
          { path: 'welcome', component: TestPage, canActivate: [anonymousGuard] },
          { path: 'account-disabled', component: TestPage, canActivate: [disabledAccountGuard] },
          {
            path: '',
            canActivate: [activeAccountGuard],
            children: [
              { path: '', component: TestPage },
              { path: 'forbidden', component: TestPage },
              {
                path: 'people',
                component: TestPage,
                canActivate: [permissionGuard('ETUDIANT.VOIR', 'PERSONNEL.VOIR')],
              },
              {
                path: 'structure',
                component: TestPage,
                canActivate: [permissionGuard('REFERENTIEL.VOIR')],
              },
            ],
          },
        ]),
      ],
    });
    router = TestBed.inject(Router);
  });

  it('should open a page with any one of its rights', async () => {
    has.mockImplementation((permission) => permission === 'PERSONNEL.VOIR');
    await router.navigateByUrl('/people');
    expect(router.url).toBe('/people');
    await router.navigateByUrl('/structure');
    expect(router.url).not.toBe('/structure');
  });

  it('should open a page to someone who has the right', async () => {
    await router.navigateByUrl('/structure');
    expect(router.url).toBe('/structure');
    expect(has).toHaveBeenCalledWith('REFERENTIEL.VOIR');
  });

  it('should explain a missing right', async () => {
    has.mockReturnValue(false);
    await router.navigateByUrl('/structure');
    expect(router.url).toBe('/forbidden');
  });

  it('should remember the page asked for when nobody is logged in', async () => {
    status.set('anonymous');
    await router.navigateByUrl('/structure?year=12');
    expect(router.parseUrl(router.url).queryParams).toEqual({ returnUrl: '/structure?year=12' });
    expect(router.url.startsWith('/welcome')).toBe(true);
  });

  it('should send an inactive account to its own page, and nobody else', async () => {
    status.set('disabled');
    await router.navigateByUrl('/structure');
    expect(router.url).toBe('/account-disabled');
    status.set('ready');
    await router.navigateByUrl('/');
    await router.navigateByUrl('/account-disabled');
    expect(router.url).toBe('/');
  });

  it('should not show the welcome page to someone already logged in', async () => {
    await router.navigateByUrl('/welcome');
    expect(router.url).toBe('/');
  });

  it('should wait while the account is unknown', async () => {
    status.set('failed');
    const opened = router.navigateByUrl('/structure');
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    expect(router.url).toBe('/');
    status.set('ready');
    TestBed.tick();
    await opened;
    expect(router.url).toBe('/structure');
  });
});
