import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { ClassGroups } from './class-groups';

const person = (personId: number, firstName: string) => ({
  personId,
  firstName,
  lastName: 'Essai',
});
const group = (id: number, name: string, members: object[]) => ({
  id,
  name,
  placementId: 4,
  archived: false,
  members,
  units: [],
});
const page = (items: object[]) => ({ items, page: 0, size: 100, total: items.length });
const line = (student: object, result = 'ENROLLED') => ({
  id: 1,
  student,
  year: { id: 3, startDate: '2026-09-01', endDate: '2027-08-31' },
  place: {
    placementId: 4,
    className: 'X1',
    level: 1,
    hasSpecialties: false,
    departmentId: 1,
    promotionId: 7,
    promotionName: 'P1',
    siteId: 1,
    siteName: 'Douala',
  },
  result,
  toConfirm: false,
  trainingPath: null,
  departures: [],
});

describe('ClassGroups', () => {
  const [ada, bo, cy] = [person(10, 'Ada'), person(11, 'Bo'), person(12, 'Cy')];
  let student: boolean;
  let groups: object[];
  let sent: unknown[];
  let refusal: object | null;
  let element: HTMLElement;
  let fixture: ComponentFixture<ClassGroups>;
  let server: HttpTestingController;

  const answerTo = (url: string): object => {
    switch (url) {
      case '/api/placements/4/groups':
        return groups;
      case '/api/academic-years':
        return [{ id: 3, startDate: '2026-09-01', endDate: '2027-08-31', state: 'OPEN' }];
      case '/api/academic-years/3/placements':
        return [{ id: 4, academicYearId: 3, classId: 1, promotionId: 7 }];
      case '/api/academic-years/3/progressions':
        return page([line(ada), line(bo), line(cy), line(person(13, 'Parti'), 'LEFT')]);
      case '/api/students/10/progressions':
        return [line(ada)];
      case '/api/departments':
        return page([{ id: 1, name: 'Ingénierie' }]);
      case '/api/departments/1/promotions':
        return page([{ id: 7, departmentId: 1, name: 'P1' }]);
      case '/api/departments/1/classes':
        return page([
          { id: 1, departmentId: 1, name: 'X1', level: 1, cycle: 1, hasSpecialties: false },
        ]);
      default:
        return [];
    }
  };

  async function settle(): Promise<void> {
    for (let round = 0; round < 6; round++) {
      TestBed.tick();
      for (const call of server.match(() => true)) {
        if (call.request.method === 'PUT') {
          sent.push(call.request.body);
          if (refusal) {
            call.flush(refusal, { status: 409, statusText: 'x' });
          } else {
            call.flush(groups);
          }
        } else {
          call.flush(answerTo(call.request.url));
        }
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  const text = () => element.textContent.replace(/\s+/g, ' ');
  const press = (label: string) => {
    const button = [...element.querySelectorAll('button')].find(
      (one) => one.textContent.trim() === label,
    );
    if (!button) {
      throw new Error(`Pas de bouton « ${label} »`);
    }
    button.click();
    TestBed.tick();
  };
  const columnOf = (name: string) =>
    element.querySelector(`app-group-board section[aria-label="${name}"]`);

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(ClassGroups);
    fixture.componentRef.setInput('placementId', '4');
    element = fixture.nativeElement as HTMLElement;
    await settle();
  }

  /** Coche Ada, qui est dans le groupe A, et la prépare pour le groupe B. */
  function moveAdaToB(): void {
    columnOf('Groupe A')?.querySelector<HTMLInputElement>('input')?.click();
    TestBed.tick();
    const target = element.querySelector<HTMLSelectElement>('app-action-bar select');
    if (target) {
      target.value = '2';
      target.dispatchEvent(new Event('change'));
    }
    press('Déplacer');
  }

  beforeEach(() => {
    student = false;
    groups = [group(1, 'Groupe A', [ada]), group(2, 'Groupe B', [bo])];
    sent = [];
    refusal = null;
    TestBed.configureTestingModule({
      imports: [
        ClassGroups,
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
          useValue: {
            has: () => !student,
            can: () => !student,
            user: () => ({ personId: 10, situations: student ? ['STUDENT'] : ['STAFF'] }),
          },
        },
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  it('should list those without a group, but not someone who left', async () => {
    await open();
    expect(text()).toContain('Cy Essai');
    expect(text()).not.toContain('Parti');
  });

  it('should send every changed group at once, and only when asked', async () => {
    await open();
    moveAdaToB();
    expect(columnOf('Groupe B')?.textContent).toContain('Ada Essai');
    expect(sent).toEqual([]);
    press('Enregistrer les groupes');
    await settle();
    expect(sent).toEqual([
      {
        groups: [
          { groupId: 1, studentIds: [] },
          { groupId: 2, studentIds: [11, 10] },
        ],
      },
    ]);
  });

  it('should send nothing when someone else changed the groups meanwhile', async () => {
    await open();
    moveAdaToB();
    groups = [group(1, 'Groupe A', [ada, cy]), group(2, 'Groupe B', [bo])];
    press('Enregistrer les groupes');
    await settle();
    expect(sent).toEqual([]);
    expect(text()).toContain("Quelqu'un a changé les groupes");
    expect(columnOf('Groupe A')?.textContent).toContain('Cy Essai');
  });

  it('should name the student refused, and keep what was prepared', async () => {
    refusal = {
      code: 'ALREADY_IN_A_GROUP',
      message: 'Déjà dans un groupe.',
      details: [{ field: 'groups[1].studentIds[1]', message: 'Groupe C' }],
    };
    await open();
    moveAdaToB();
    press('Enregistrer les groupes');
    await settle();
    expect(text()).toContain('Ada Essai : Groupe C');
    expect(columnOf('Groupe B')?.textContent).toContain('Ada Essai');
  });

  it('should show a student only their group, with nothing to change', async () => {
    student = true;
    groups = [group(1, 'Groupe A', [ada, bo])];
    await open();
    expect(columnOf('Groupe A')?.textContent).toContain('Bo Essai');
    expect(element.querySelector('app-group-board input')).toBeNull();
    expect(text()).not.toContain('Nouveau groupe');
    expect(text()).not.toContain('Sans groupe');
  });
});
