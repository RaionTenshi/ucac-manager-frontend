import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { ClassProgramme } from './class-programme';

const PROGRAMME_URL = '/api/placements/31/programme';
const MODULE = { id: 4, title: 'Algèbre', titleEn: null, credits: 3, archived: false };
const LINE = { id: 90, moduleId: 4, title: 'Algèbre', titleEn: null, credits: 3 };
const UNIT = {
  unitId: 7,
  number: 'UE 1.1',
  code: null,
  credits: 3,
  semesterId: 1,
  semesterName: 'Semestre 1',
  specialties: [],
  lines: [LINE],
  archived: true,
};
const NEXT = { ...UNIT, unitId: 8, archived: false };
const inCatalogue = { number: 'UE 1.1', code: null, prerequisite: null, credits: 3 };

describe('ClassProgramme', () => {
  let yearState: string;
  let canUpdate: boolean;
  let credits: number | null;

  const page = (items: readonly unknown[]) => ({ items, total: items.length });
  const answer = (url: string): object => {
    switch (url) {
      case '/api/academic-years':
        return [{ id: 12, startDate: '2026-10-01', endDate: '2027-06-30', state: yearState }];
      case '/api/academic-years/12/placements':
        return [{ id: 31, academicYearId: 12, classId: 1, promotionId: 2 }];
      case '/api/departments':
        return page([{ id: 1, name: 'Ingénieurs' }]);
      case '/api/departments/1/classes':
        return page([{ id: 1, name: 'X1', level: 1, cycle: 1, hasSpecialties: false }]);
      case '/api/departments/1/promotions':
        return page([{ id: 2, name: 'X2031', departmentId: 1 }]);
      case '/api/semesters':
        return [
          { id: 1, name: 'Semestre 1' },
          { id: 2, name: 'Semestre 2' },
        ];
      case '/api/teaching-units':
        return page([{ ...inCatalogue, id: 8, modules: [MODULE], archived: false }]);
      default:
        return [{ ...UNIT, credits }];
    }
  };
  let fixture: ComponentFixture<ClassProgramme>;
  let element: HTMLElement;
  let server: HttpTestingController;

  async function settle(): Promise<void> {
    for (let round = 0; round < 6; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        call.flush(answer(call.request.url));
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  const button = (text: string) =>
    [...element.querySelectorAll('button')].filter((one) => one.textContent.trim() === text).at(-1);

  async function open(): Promise<void> {
    HTMLDialogElement.prototype.showModal = vi.fn();
    TestBed.configureTestingModule({
      imports: [
        ClassProgramme,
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
            has: () => true,
            can: (permission: string) => canUpdate || permission !== 'PROGRAMME.MODIFIER',
            user: () => ({ personId: 1, situations: ['STAFF'] }),
          },
        },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ClassProgramme);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  }

  beforeEach(() => {
    yearState = 'OPEN';
    canUpdate = true;
    credits = 3;
  });

  it('should show both semesters, and what is an old version', async () => {
    await open();
    expect(element.querySelector('h1')?.textContent).toContain('Programme de X1');
    expect(element.textContent).toContain('Algèbre');
    expect(element.textContent).toContain('Ancienne version');
    expect(element.textContent).toContain('Aucune UE dans ce semestre.');
  });

  it('should only be read once the year is closed, without calling the old version a problem', async () => {
    yearState = 'CLOSED';
    await open();
    expect(button('Ajouter une UE')).toBeUndefined();
    expect(button('Modifier')).toBeUndefined();
    expect(element.textContent).not.toContain('Ancienne version');
    expect(element.textContent).toContain('Cette année est fermée');
  });

  it('should lead to the missing credits only when some are missing', async () => {
    await open();
    const link = () => element.querySelector('a[href*="credits=missing"]');
    expect(link()).toBeNull();
    credits = null;
    TestBed.resetTestingModule();
    await open();
    expect(link()).not.toBeNull();
  });

  it('should offer no change without the right', async () => {
    canUpdate = false;
    await open();
    expect(button('Ajouter une UE')).toBeUndefined();
    expect(button('Modifier')).toBeUndefined();
  });

  it('should replace a unit, and show the programme that the server returns', async () => {
    await open();
    button('Modifier')?.click();
    await settle();
    button('Remplacer')?.click();
    await settle();
    expect(element.textContent).toContain('Même numéro');
    element.querySelector<HTMLInputElement>('input[type=radio]')?.click();
    await settle();
    button('Remplacer')?.click();
    await settle();
    const call = server.expectOne(`${PROGRAMME_URL}/7/replace`);
    expect(call.request.body).toEqual({ unitId: 8 });
    call.flush([NEXT]);
    await settle();
    expect(element.querySelector('dialog')).toBeNull();
    expect(element.textContent).not.toContain('Ancienne version');
  });

  it('should say what blocks a removal, and keep the unit', async () => {
    await open();
    button('Modifier')?.click();
    await settle();
    button('Retirer du programme')?.click();
    await settle();
    button('Retirer du programme')?.click();
    await settle();
    server.expectOne(`${PROGRAMME_URL}/7/archive`).flush(
      {
        code: 'PROGRAMME_LINE_IN_USE',
        message: 'Des activités utilisent encore cette UE.',
        requirement: 'PRG-04',
        details: [{ field: 'activity', message: 'Cours d’algèbre' }],
      },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();
    expect(element.querySelector('dialog')?.textContent).toContain('Cours d’algèbre');
    expect(element.querySelector('app-block-map')?.textContent).toContain('UE 1.1');
  });
});
