import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { StudentProgress } from './student-progress';

describe('StudentProgress', () => {
  let fixture: ComponentFixture<StudentProgress>;
  let element: HTMLElement;
  let server: HttpTestingController;

  const LEFT = {
    id: 3,
    student: { personId: 7, firstName: 'Amina', lastName: 'Abena', matricule: null },
    year: { id: 11, startDate: '2025-09-01', endDate: '2026-08-31' },
    place: {
      placementId: 3,
      className: 'X2',
      level: 2,
      hasSpecialties: false,
      departmentId: 1,
      promotionId: 4,
      promotionName: 'X2029',
      siteId: 1,
      siteName: 'Douala',
    },
    result: 'LEFT',
    toConfirm: false,
    trainingPath: null,
    departures: [{ date: '2026-02-10', reason: 'Voyage' }],
  };
  const ANSWERS: Readonly<Record<string, unknown>> = {
    '/api/students/7/progressions': [LEFT],
    '/api/academic-years': [
      { id: 11, startDate: '2025-09-01', endDate: '2026-08-31', state: 'CLOSED' },
      { id: 12, startDate: '2026-09-01', endDate: '2027-08-31', state: 'OPEN' },
    ],
    '/api/sites': { items: [{ id: 1, name: 'Douala', timeZone: 'Africa/Douala' }], total: 1 },
    '/api/departments/1/promotions': {
      items: [{ id: 4, name: 'X2029', departmentId: 1 }],
      total: 1,
    },
    '/api/departments/1/classes': {
      items: [{ id: 2, name: 'X2', level: 2, cycle: 1, hasSpecialties: false }],
      total: 1,
    },
    '/api/academic-years/12/placements': [
      { id: 1, academicYearId: 12, classId: 2, promotionId: 4 },
    ],
  };

  async function settle(): Promise<void> {
    for (let round = 0; round < 5; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        call.flush(ANSWERS[call.request.url] ?? []);
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  const button = (text: string) =>
    [...element.querySelectorAll('button')].filter((one) => one.textContent.trim() === text).at(-1);

  const write = (field: HTMLInputElement | HTMLSelectElement | undefined, value: string) => {
    if (field) {
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    TestBed.configureTestingModule({
      imports: [
        StudentProgress,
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
          useValue: { has: () => true, can: () => true, user: () => ({ personId: 1 }) },
        },
      ],
    });
  });

  it('should enrol again a student who left, and keep the choices after a refusal', async () => {
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StudentProgress);
    fixture.componentRef.setInput('personId', '7');
    element = fixture.nativeElement as HTMLElement;
    await settle();
    expect(button('Noter un retour')).toBeUndefined();
    button('Réinscrire')?.click();
    await settle();
    const lists = () => [...element.querySelectorAll<HTMLSelectElement>('dialog select')];
    write(lists()[1], '4');
    write(lists()[2], '1');
    button('Réinscrire')?.click();
    await settle();
    const call = server.expectOne({ method: 'POST', url: '/api/students/7/enrolments' });
    expect(call.request.body).toEqual({ academicYearId: 12, promotionId: 4, siteId: 1 });
    call.flush(
      { code: 'ENROLMENT_DOES_NOT_FOLLOW', message: 'Cette classe ne suit pas.' },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();
    expect(element.textContent).toContain('Cette classe ne suit pas.');
    expect(lists().map((one) => one.value)).toEqual(['12', '4', '1']);
  });
});
