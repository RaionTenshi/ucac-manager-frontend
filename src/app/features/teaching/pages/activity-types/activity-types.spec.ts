import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { ActivityTypes } from './activity-types';

const BEHAVIOUR = {
  withModule: true,
  inGroups: false,
  withCompany: false,
  withCost: false,
  grantedBudgetRequired: false,
  presenceMode: 'TEACHER',
};
const type = (id: number, name: string, defence: boolean) => ({
  id,
  name,
  defence,
  archived: false,
  behaviour: BEHAVIOUR,
});

describe('ActivityTypes', () => {
  const answer = (): object => [type(1, 'Cours', false), type(2, 'Soutenance', true)];
  let fixture: ComponentFixture<ActivityTypes>;
  let element: HTMLElement;
  let server: HttpTestingController;

  async function settle(): Promise<void> {
    for (let round = 0; round < 6; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        call.flush(answer());
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  const button = (text: string) =>
    [...element.querySelectorAll('button')].filter((one) => one.textContent.trim() === text).at(-1);

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    TestBed.configureTestingModule({
      imports: [
        ActivityTypes,
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
        }),
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_BASE_URL, useValue: '/api' },
        {
          provide: CurrentAccount,
          useValue: { has: () => true, can: () => true, user: () => null },
        },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ActivityTypes);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  });

  it('should not offer to delete the type of the defences', () => {
    const labels = [...element.querySelectorAll('button')].map((one) =>
      one.getAttribute('aria-label'),
    );
    expect(labels).toContain('Supprimer Cours');
    expect(labels).not.toContain('Supprimer Soutenance');
  });

  it('should lock the behaviour of a type in use, and still save its new name', async () => {
    element.querySelector<HTMLButtonElement>('[aria-label="Modifier Cours"]')?.click();
    await settle();
    const boxes = () => [...element.querySelectorAll<HTMLInputElement>('dialog [type=checkbox]')];
    boxes()[1]?.click();
    const name = element.querySelector<HTMLInputElement>('dialog input:not([type=checkbox])');
    if (name) {
      name.value = 'Cours magistral';
      name.dispatchEvent(new Event('input', { bubbles: true }));
    }
    button('Enregistrer')?.click();
    await settle();
    const refused = server.expectOne({ method: 'PUT', url: '/api/activity-types/1' });
    expect(refused.request.body).toMatchObject({ behaviour: { inGroups: true } });
    const failure = { code: 'ACTIVITY_TYPE_LOCKED', message: 'Déjà utilisé.', details: [] };
    refused.flush(failure, { status: 409, statusText: 'Conflict' });
    await settle();
    expect(boxes().every((one) => one.disabled)).toBe(true);
    expect(boxes().map((one) => one.checked)).toEqual([true, false, false, false, false]);
    button('Enregistrer')?.click();
    await settle();
    const call = server.expectOne({ method: 'PUT', url: '/api/activity-types/1' });
    expect(call.request.body).toEqual({ name: 'Cours magistral', behaviour: BEHAVIOUR });
  });
});
