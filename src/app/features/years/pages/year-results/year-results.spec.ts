import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { YearResults } from './year-results';

interface Student {
  readonly id: number;
  readonly name: string;
  readonly result: string;
  readonly toConfirm?: boolean;
}

describe('YearResults', () => {
  let fixture: ComponentFixture<YearResults>;
  let element: HTMLElement;
  let server: HttpTestingController;
  let students: readonly Student[];
  let state: string;

  const lineOf = (student: Student) => ({
    id: student.id,
    student: { personId: student.id, firstName: student.name, lastName: null, matricule: null },
    year: { id: 12, startDate: '2026-09-01', endDate: '2027-08-31' },
    place: {
      placementId: 3,
      className: 'X4',
      level: 4,
      hasSpecialties: true,
      departmentId: 1,
      promotionId: 2,
      promotionName: 'X2028',
      siteId: 1,
      siteName: 'Douala',
    },
    result: student.result,
    toConfirm: student.toConfirm ?? false,
    trainingPath: null,
    departures: [],
  });

  async function settle(): Promise<void> {
    for (let round = 0; round < 5; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        const { url } = call.request;
        if (url === '/api/academic-years') {
          call.flush([{ id: 12, startDate: '2026-09-01', endDate: '2027-08-31', state }]);
        } else if (url.endsWith('/result-counts')) {
          const results = [...new Set(students.map((one) => one.result))];
          call.flush(
            results.map((result) => ({
              promotionId: 2,
              promotionName: 'X2028',
              placementId: 3,
              className: 'X4',
              result,
              count: students.filter((one) => one.result === result).length,
            })),
          );
        } else if (url.endsWith('/progressions')) {
          call.flush({ items: students.map(lineOf), total: students.length });
        } else if (url.endsWith('/classes')) {
          const classes = [4, 5].map((level) => ({
            id: level,
            name: `X${level}`,
            level,
            cycle: 2,
            hasSpecialties: true,
          }));
          call.flush({ items: classes, total: 2 });
        } else {
          call.flush([]);
        }
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  async function open(list: readonly Student[], address = {}, yearState = 'OPEN'): Promise<void> {
    students = list;
    state = yearState;
    TestBed.overrideProvider(ActivatedRoute, { useValue: { queryParams: of(address) } });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(YearResults);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  }

  const button = (text: string) =>
    [...element.querySelectorAll('button')].filter((one) => one.textContent.trim() === text).at(-1);

  const press = async (text: string) => {
    button(text)?.click();
    await settle();
  };

  const check = async (name: string) => {
    const label = [...element.querySelectorAll('label')].find((one) =>
      one.textContent.includes(`Choisir ${name}`),
    );
    label?.querySelector('input')?.click();
    await settle();
  };

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    TestBed.configureTestingModule({
      imports: [
        YearResults,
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
        { provide: ActivatedRoute, useValue: {} },
        { provide: CurrentAccount, useValue: { has: () => true, can: () => true } },
      ],
    });
  });

  it('should decide the chosen students in one request', async () => {
    await open([
      { id: 7, name: 'Amina', result: 'ENROLLED' },
      { id: 8, name: 'Boris', result: 'ENROLLED' },
    ]);
    await check('Amina');
    await check('Boris');
    const select = element.querySelector<HTMLSelectElement>('app-action-bar select');
    expect([...(select?.options ?? [])].map((one) => one.value)).toEqual([
      '',
      'PROMOTED',
      'REPEATING',
      'ENROLLED',
    ]);
    if (select) {
      select.value = 'PROMOTED';
      select.dispatchEvent(new Event('change'));
    }
    await settle();
    await press('Décider');
    expect(element.textContent).toContain('X4, 2 étudiant(s)\u00a0: Admis');
    await press('Décider');
    const call = server.expectOne({ method: 'PUT', url: '/api/academic-years/12/results' });
    expect(call.request.body).toEqual({ studentIds: [7, 8], result: 'PROMOTED' });
    call.flush(
      {
        code: 'RESULT_NOT_POSSIBLE',
        message: 'Impossible.',
        details: [{ field: 'studentIds[1]', code: 'LATER_ENROLMENT_EXISTS', message: 'null null' }],
      },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();
    expect(element.textContent).toContain("Boris\u00a0: a déjà une place dans l'année suivante");
    expect(element.textContent).not.toContain('null null');
  });

  it('should keep the chosen students when the answer is lost', async () => {
    await open([{ id: 7, name: 'Amina', result: 'ENROLLED' }]);
    await check('Amina');
    const select = element.querySelector<HTMLSelectElement>('app-action-bar select');
    if (select) {
      select.value = 'PROMOTED';
      select.dispatchEvent(new Event('change'));
    }
    await settle();
    await press('Décider');
    await press('Décider');
    server.expectOne({ method: 'PUT' }).error(new ProgressEvent('error'));
    await settle();
    await press('Annuler');
    expect(element.textContent).toContain('Étudiants choisis\u00a0: 1');
  });

  it('should stop confirming at a refusal, and send only the rest next time', async () => {
    await open([
      { id: 7, name: 'Amina', result: 'PROMOTED', toConfirm: true },
      { id: 8, name: 'Boris', result: 'LEFT', toConfirm: true },
    ]);
    await press('Tout confirmer (2)');
    await press('Confirmer');
    const first = server.expectOne({ method: 'PUT' });
    expect(first.request.body).toEqual({ studentIds: [7], result: 'PROMOTED' });
    first.flush([]);
    await settle();
    const second = server.expectOne({ method: 'PUT' });
    expect(second.request.body).toEqual({ studentIds: [8], result: 'LEFT' });
    students = [
      { id: 7, name: 'Amina', result: 'PROMOTED' },
      { id: 8, name: 'Boris', result: 'LEFT', toConfirm: true },
    ];
    second.flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(element.textContent).toContain('Garder ces résultats\u00a0? (1)');
    await press('Confirmer');
    expect(server.expectOne({ method: 'PUT' }).request.body).toEqual({
      studentIds: [8],
      result: 'LEFT',
    });
  });

  it('should show only what the address asks for', async () => {
    await open(
      [
        { id: 7, name: 'Amina', result: 'PROMOTED' },
        { id: 8, name: 'Boris', result: 'ENROLLED' },
      ],
      { promotion: '2', result: 'PROMOTED' },
    );
    const columns = element.querySelector('app-result-columns')?.textContent;
    expect(columns).toContain('Amina');
    expect(columns).not.toContain('Boris');
  });

  it('should only read a closed year, and say when no year is open', async () => {
    await open([{ id: 7, name: 'Amina', result: 'PROMOTED' }], {}, 'CLOSED');
    expect(element.textContent).toContain("Aucune année n'est ouverte");
    fixture.componentRef.setInput('yearId', '12');
    await settle();
    expect(element.textContent).toContain('Amina');
    expect(element.querySelector('app-result-columns input')).toBeNull();
    expect(button('Choisir un PFI')).toBeUndefined();
  });
});
