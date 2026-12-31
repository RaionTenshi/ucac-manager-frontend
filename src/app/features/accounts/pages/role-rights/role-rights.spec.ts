import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { RoleRights } from './role-rights';

const RIGHTS = [
  { code: 'COURS.VOIR', description: '', scopes: ['PROMOTION', 'SCHOOL'], used: true },
  { code: 'COURS.CREER', description: '', scopes: ['SCHOOL'], used: true },
  { code: 'GROUPE.VOIR', description: '', scopes: [], used: false },
];
const SEE = { permission: 'COURS.VOIR', scope: 'SCHOOL', targetId: null };
const roleWith = (permissions: readonly object[]) => ({
  id: 2,
  name: 'Pilote',
  allRights: false,
  staffOnly: true,
  archivedAt: null,
  permissions,
});

describe('RoleRights', () => {
  let fixture: ComponentFixture<RoleRights>;
  let element: HTMLElement;
  let server: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;
  let role: object;

  async function settle(): Promise<void> {
    for (let round = 0; round < 4; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        const { url } = call.request;
        if (url === '/api/roles/2') call.flush(role);
        else if (url === '/api/permissions') call.flush(RIGHTS);
        else if (url.endsWith('/holders') || url === '/api/roles') call.flush([]);
        else call.flush({ items: [], total: 0 });
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  async function open(roleId?: string): Promise<void> {
    TestBed.overrideProvider(CurrentAccount, {
      useValue: {
        has: () => true,
        can: () => true,
        user: () => ({ accountId: 9, administrator: true, grants: [] }),
      },
    });
    server = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(RoleRights);
    fixture.componentRef.setInput('roleId', roleId);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  }

  async function press(text: string): Promise<void> {
    [...element.querySelectorAll('button')]
      .reverse()
      .find((one) => one.textContent.trim().startsWith(text))
      ?.click();
    await settle();
  }

  async function tick(text: string): Promise<void> {
    const label = [...element.querySelectorAll('label')].find((one) =>
      one.textContent.includes(text),
    );
    element.querySelector<HTMLInputElement>(`[id="${label?.htmlFor ?? ''}"]`)?.click();
    await settle();
  }

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    role = roleWith([SEE]);
    TestBed.configureTestingModule({
      imports: [
        RoleRights,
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
      ],
    });
  });

  it('should show the changes, read the role again, then save all its rights', async () => {
    await open('2');
    await press('UE et modules');
    await tick('Ajouter une UE ou un module');
    await press('Vérifier et enregistrer');
    expect(element.querySelector('app-changes-summary')?.textContent).toContain('Ajouter une UE');
    await press('Enregistrer');
    const call = server.expectOne({ method: 'PUT', url: '/api/roles/2/permissions' });
    expect(call.request.body).toEqual({
      permissions: [
        { permission: 'COURS.VOIR', scope: 'SCHOOL' },
        { permission: 'COURS.CREER', scope: 'SCHOOL' },
      ],
    });
    call.flush(roleWith([SEE]));
    await settle();
    expect(navigate).toHaveBeenCalledWith(['/roles', 2]);
    expect(fixture.componentInstance.canLeave()).toBe(true);
  });

  it('should save nothing when someone else changed the role meanwhile', async () => {
    await open('2');
    await press('UE et modules');
    await tick('Ajouter une UE ou un module');
    await press('Vérifier et enregistrer');
    role = roleWith([]);
    await press('Enregistrer');
    server.expectNone((request) => request.method === 'PUT');
    expect(element.textContent).toContain("Quelqu'un a changé ce rôle");
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should ask for the missing scope before showing the changes', async () => {
    role = roleWith([]);
    await open('2');
    await press('UE et modules');
    await tick('Voir les UE et leurs modules');
    await press('Vérifier et enregistrer');
    expect(element.textContent).toContain("Dites jusqu'où va ce droit.");
    expect(element.querySelector('app-changes-summary')).toBeNull();
  });

  it('should not offer a right that the app does not use', async () => {
    await open('2');
    expect(element.textContent).not.toContain('Groupes');
  });

  it('should still show an unused right that the role already holds', async () => {
    role = roleWith([{ permission: 'GROUPE.VOIR', scope: 'SCHOOL', targetId: null }]);
    await open('2');
    expect(element.textContent).toContain('Groupes');
  });

  it('should not create a role without a name', async () => {
    await open();
    await press('Vérifier et enregistrer');
    expect(element.querySelector('app-changes-summary')).toBeNull();
    expect(element.querySelector('[aria-invalid="true"]')).not.toBeNull();
  });

  it('should never change the administrator role', async () => {
    role = { ...roleWith([]), allRights: true };
    await open('2');
    expect(element.querySelector('form')).toBeNull();
    expect(element.textContent).toContain('a toujours tous les droits');
  });
});
