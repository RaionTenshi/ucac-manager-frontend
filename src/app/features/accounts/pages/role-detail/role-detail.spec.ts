import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { RoleDetail } from './role-detail';

const ROLE = {
  id: 2,
  name: 'Pilote',
  allRights: false,
  staffOnly: true,
  archivedAt: null,
  permissions: [{ permission: 'COURS.VOIR', scope: 'SCHOOL', targetId: null }],
};
const holder = (accountId: number, change: object = {}) => ({
  accountId,
  personId: accountId,
  lastName: `Personne ${accountId}`,
  roleId: 2,
  roleName: 'Pilote',
  staffOnly: true,
  start: '2020-01-01T00:00:00Z',
  end: null,
  state: 'CURRENT',
  inForce: true,
  ...change,
});

describe('RoleDetail', () => {
  let fixture: ComponentFixture<RoleDetail>;
  let element: HTMLElement;

  async function open(holders: readonly object[], role: object = ROLE): Promise<void> {
    TestBed.configureTestingModule({
      imports: [
        RoleDetail,
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
          preloadLangs: true,
        }),
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_BASE_URL, useValue: '/api' },
        {
          provide: CurrentAccount,
          useValue: {
            has: () => true,
            can: () => true,
            user: () => ({ accountId: 1, administrator: true, grants: [] }),
          },
        },
      ],
    });
    const server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RoleDetail);
    fixture.componentRef.setInput('roleId', '2');
    element = fixture.nativeElement as HTMLElement;
    for (let round = 0; round < 4; round++) {
      TestBed.tick();
      for (const call of server.match(() => true)) {
        const { url } = call.request;
        if (url === '/api/roles/2') call.flush(role);
        else if (url.endsWith('/holders')) call.flush(holders);
        else if (url.endsWith('/permissions') || url.endsWith('/academic-years')) call.flush([]);
        else call.flush({ items: [], total: 0 });
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  const buttons = () =>
    [...element.querySelectorAll('button, a')].map((one) => one.textContent.trim());

  it('should let another person change the role', async () => {
    await open([holder(5)]);
    expect(buttons()).toEqual(expect.arrayContaining(['Modifier les droits', 'Supprimer']));
  });

  it('should close the changes to someone who holds the role, and say why', async () => {
    await open([holder(1)]);
    expect(buttons()).not.toContain('Modifier les droits');
    expect(buttons()).not.toContain('Supprimer');
    expect(element.textContent).toContain('Vous avez ce rôle');
  });

  it('should not guess why a role is blocked', async () => {
    await open([holder(5, { inForce: false })]);
    expect(element.textContent).toContain('Bloqué');
    expect(element.textContent).not.toContain('contrat');
  });

  it('should only show the history of a deleted role', async () => {
    const past = holder(5, { state: 'ENDED', end: '2021-01-01T00:00:00Z', inForce: false });
    await open([past], { ...ROLE, archivedAt: '2022-01-01T00:00:00Z' });
    expect(buttons()).not.toContain('Renommer');
    expect(element.textContent).toContain('Personne 5');
  });

  it('should show fifty holders at a time', async () => {
    await open(Array.from({ length: 60 }, (_one, place) => holder(place + 5)));
    expect(element.querySelectorAll('app-period-card')).toHaveLength(50);
    expect(element.querySelector('app-span-timeline')).toBeNull();
  });
});
