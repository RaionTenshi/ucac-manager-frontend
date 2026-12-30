import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { PersonRecord } from './person-record';

const PERSON = {
  id: 2,
  firstName: 'Amina',
  lastName: 'Abena',
  nationalityIds: [],
  situations: ['STUDENT', 'STAFF'],
};
const CONTRACT = {
  id: 3,
  personId: 2,
  type: 'PERMANENT',
  state: 'ACTIVE',
  startDate: '2020-09-01',
  endDate: null,
};
const SESSION = {
  id: 9,
  activityName: 'Réseaux avancés',
  day: '2027-01-12',
  start: '2027-01-12T08:00:00+01:00',
  end: '2027-01-12T10:00:00+01:00',
};

describe('PersonRecord', () => {
  let fixture: ComponentFixture<PersonRecord>;
  let element: HTMLElement;
  let server: HttpTestingController;
  let rights: readonly string[];
  let asked: string[];
  let sessions: object[];

  async function answerReads(): Promise<void> {
    for (let round = 0; round < 5; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        const { url } = call.request;
        asked.push(url);
        if (url === '/api/persons/2') call.flush(PERSON);
        else if (url === '/api/students/2') call.flush({ personId: 2, matricule: 'X30-002' });
        else if (url.endsWith('/persons/2/contracts')) call.flush([CONTRACT]);
        else if (url.endsWith('/blocking-sessions')) call.flush(sessions);
        else if (url.endsWith('/nationalities')) call.flush({ items: [], total: 0 });
        else call.flush([]);
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  async function open(granted: readonly string[], personId = 1): Promise<void> {
    rights = granted;
    const holds = (permission: string) => rights.includes(permission);
    TestBed.overrideProvider(CurrentAccount, {
      useValue: { has: holds, can: holds, user: () => ({ personId }), reload: vi.fn() },
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PersonRecord);
    fixture.componentRef.setInput('personId', '2');
    element = fixture.nativeElement as HTMLElement;
    await answerReads();
  }

  function button(text: string): HTMLButtonElement | undefined {
    return [...element.querySelectorAll('button')]
      .reverse()
      .find((one) => one.textContent.trim() === text);
  }

  function write(selector: string, value: string): void {
    const field = element.querySelector<HTMLInputElement>(selector);
    if (field) {
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    asked = [];
    sessions = [];
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
          preloadLangs: true,
        }),
      ],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
        { provide: CurrentAccount, useValue: {} },
      ],
    });
  });

  it('should show their own record to anyone, read-only and without forbidden calls', async () => {
    await open([], 2);
    expect(element.querySelector('h1')?.textContent).toContain('Amina Abena');
    expect(element.textContent).toContain('X30-002');
    expect(element.querySelectorAll('button')).toHaveLength(0);
    expect(asked).toEqual(
      expect.arrayContaining(['/api/persons/2', '/api/students/2', '/api/students/2/progressions']),
    );
    expect(asked.some((url) => /contracts|parents|qualifications/.test(url))).toBe(false);
  });

  it('should hide the staff part from someone who only sees students', async () => {
    await open([PERMISSIONS.viewStudents]);
    expect(element.textContent).toContain(fr.people.record.parents);
    expect(element.textContent).not.toContain(fr.people.record.contracts);
    expect(asked.some((url) => url.endsWith('/contracts'))).toBe(false);
  });

  it('should refuse to end a contract while sessions remain', async () => {
    sessions = [SESSION];
    await open([PERMISSIONS.viewStaff, PERMISSIONS.updateStaff]);
    button('Terminer le contrat')?.click();
    await answerReads();
    write('dialog input[type=date]', '2027-01-05');
    await answerReads();
    expect(element.textContent).toContain('Réseaux avancés');
    expect(element.querySelector<HTMLButtonElement>('dialog [type=submit]')?.disabled).toBe(true);
  });

  it('should end a contract only after the confirmation, and keep the form on a refusal', async () => {
    await open([PERMISSIONS.viewStaff, PERMISSIONS.updateStaff]);
    button('Terminer le contrat')?.click();
    await answerReads();
    write('dialog input[type=date]', '2027-01-05');
    write('dialog input:not([type=date])', 'Retraite');
    await answerReads();
    element.querySelector<HTMLButtonElement>('dialog [type=submit]')?.click();
    await answerReads();
    server.expectNone((request) => request.method === 'POST');

    button('Terminer le contrat')?.click();
    const call = server.expectOne('/api/contracts/3/terminate');
    expect(call.request.body).toEqual({ endDate: '2027-01-05', reason: 'Retraite' });
    call.flush(
      { code: 'CONTRACT_HAS_SESSIONS', message: 'Il reste une séance.', details: [] },
      { status: 409, statusText: 'Conflict' },
    );
    await answerReads();
    expect(element.textContent).toContain('Il reste une séance.');
    expect(element.querySelector<HTMLInputElement>('dialog input[type=date]')?.value).toBe(
      '2027-01-05',
    );
  });
});
