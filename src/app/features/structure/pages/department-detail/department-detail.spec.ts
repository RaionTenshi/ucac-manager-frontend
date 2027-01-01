import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import { Confirmation } from '@core/feedback/services/confirmation';
import fr from '../../../../../../public/i18n/fr.json';
import { DepartmentDetail } from './department-detail';

/** Les réponses du faux serveur. `x1` change pendant le test. */
const YEARS = [
  { id: 12, startDate: '2026-10-01', endDate: '2027-06-30', state: 'OPEN' },
  { id: 11, startDate: '2025-10-01', endDate: '2026-06-30', state: 'CLOSED' },
];
const x1 = { id: 1, name: 'X1', archivedAt: null, level: 1, cycle: 1, hasSpecialties: false };
const oldClass = { ...x1, id: 9, name: 'Prépa', archivedAt: '2026-08-01T00:00:00Z' };
const promotion = { departmentId: 1, id: 7, name: 'X2031', archivedAt: null };
const list = (...items: object[]) => ({ items, total: items.length });

describe('DepartmentDetail', () => {
  let fixture: ComponentFixture<DepartmentDetail>;
  let element: HTMLElement;
  let server: HttpTestingController;
  let classes: object[];
  const can = vi.fn<() => boolean>();

  /** Répond à toutes les lectures en attente, jusqu'à ce que la page soit calme. */
  async function answerReads(): Promise<void> {
    for (let round = 0; round < 4; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        const { url, params } = call.request;
        const archived = String(params.get('archived')) === 'true';
        if (url === '/api/academic-years') call.flush(YEARS);
        else if (url.endsWith('/12/placements'))
          call.flush([{ id: 1, academicYearId: 12, classId: 1, promotionId: 7 }]);
        else if (url.endsWith('/11/placements'))
          call.flush([{ id: 2, academicYearId: 11, classId: 9, promotionId: 7 }]);
        else if (url.endsWith('/classes')) call.flush(list(...(archived ? [oldClass] : classes)));
        else if (url.endsWith('/promotions')) call.flush(list(...(archived ? [] : [promotion])));
        else call.flush({ id: 1, name: 'X', archivedAt: null });
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  function press(text: string): void {
    [...element.querySelectorAll('button')]
      .find((one) => one.textContent.trim() === text || one.ariaLabel === text)
      ?.click();
  }

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    classes = [x1];
    can.mockReset().mockReturnValue(true);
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
        { provide: CurrentAccount, useValue: { can } },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DepartmentDetail);
    fixture.componentRef.setInput('departmentId', '1');
    element = fixture.nativeElement as HTMLElement;
    await answerReads();
  });

  it('should show each promotion on its step of the open year', () => {
    const steps = element.querySelector('app-level-path');
    expect(steps?.textContent).toContain('X1');
    expect(steps?.querySelector('a')?.getAttribute('href')).toBe(
      '/structure/departments/1/promotions/7',
    );
  });

  it('should still show a deleted class in a past year, marked as deleted', async () => {
    fixture.componentRef.setInput('year', '11');
    await answerReads();
    const path = element.querySelector('app-level-path')?.textContent;
    expect(path).toContain('Prépa');
    expect(path).toContain(fr.structure.deleted);
    expect(element.querySelector('app-class-card')?.textContent).not.toContain('Prépa');
  });

  it('should keep a class still in use, and say what uses it', async () => {
    press('Supprimer X1');
    await fixture.whenStable();
    expect(element.querySelector('dialog')?.textContent).toContain('Supprimer la classe X1 ?');
    [...element.querySelectorAll<HTMLButtonElement>('dialog button')].at(-1)?.click();
    server.expectOne('/api/departments/1/classes/1/archive').flush(
      {
        code: 'ITEM_IN_USE',
        message: 'Cette classe est encore utilisée.',
        details: [{ message: 'Promotion X2031, 2026-2027' }],
      },
      { status: 409, statusText: 'Conflict' },
    );
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    const dialog = element.querySelector('dialog')?.textContent;
    expect(dialog).toContain('Cette classe est encore utilisée.');
    expect(dialog).toContain('Promotion X2031, 2026-2027');
    expect(element.querySelectorAll('app-class-card')).toHaveLength(1);
    expect(TestBed.inject(Confirmation).text()).toBeNull();
  });

  it('should remove a class only after the answer of the server', async () => {
    press('Supprimer X1');
    await fixture.whenStable();
    [...element.querySelectorAll<HTMLButtonElement>('dialog button')].at(-1)?.click();
    const call = server.expectOne('/api/departments/1/classes/1/archive');
    expect(element.querySelectorAll('app-class-card')).toHaveLength(1);
    classes = [];
    call.flush({ ...x1, archivedAt: '2026-12-30T10:00:00Z' });
    await answerReads();
    expect(element.querySelector('dialog')).toBeNull();
    expect(element.querySelectorAll('app-class-card')).toHaveLength(0);
    expect(TestBed.inject(Confirmation).text()?.key).toBe('structure.done.classDeleted');
  });

  it('should show no action without the rights', async () => {
    can.mockReturnValue(false);
    fixture = TestBed.createComponent(DepartmentDetail);
    fixture.componentRef.setInput('departmentId', '1');
    element = fixture.nativeElement as HTMLElement;
    await answerReads();
    expect(element.querySelector('app-class-card')).not.toBeNull();
    expect(element.querySelectorAll('button')).toHaveLength(0);
  });
});
