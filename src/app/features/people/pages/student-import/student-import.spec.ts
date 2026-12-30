import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { StudentImport } from './student-import';

const ADDRESS = '/api/imports/students?academicYearId=12';

describe('StudentImport', () => {
  let fixture: ComponentFixture<StudentImport>;
  let element: HTMLElement;
  let server: HttpTestingController;

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  async function pick(name: string): Promise<void> {
    const field = element.querySelector<HTMLInputElement>('input[type=file]');
    if (field) {
      Object.defineProperty(field, 'files', {
        configurable: true,
        value: [new File(['x'], name)],
      });
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    await settle();
  }

  function send(): void {
    [...element.querySelectorAll('button')]
      .find((one) => one.textContent.trim() === fr.people.import.send)
      ?.click();
  }

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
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
      ],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StudentImport);
    element = fixture.nativeElement as HTMLElement;
    TestBed.tick();
    server.expectOne('/api/academic-years').flush([
      { id: 11, startDate: '2025-10-01', endDate: '2026-06-30', state: 'CLOSED' },
      { id: 12, startDate: '2026-10-01', endDate: '2027-06-30', state: 'OPEN' },
    ]);
    await settle();
  });

  it('should refuse a wrong file without calling the server', async () => {
    await pick('students.csv');
    expect(element.textContent).toContain(fr.people.import.wrongType);
    send();
    server.expectNone(ADDRESS);
  });

  it('should show each error on its line and column, and say that nothing was saved', async () => {
    await pick('students.xlsx');
    send();
    server.expectOne(ADDRESS).flush(
      {
        code: 'IMPORT_REJECTED',
        message: 'Le fichier contient des erreurs.',
        details: [{ line: 3, field: 'sex', message: 'Écrivez M ou F.' }],
      },
      { status: 422, statusText: 'Refused' },
    );
    await settle();
    const sheet = element.querySelector('app-import-error-sheet');
    expect(sheet?.textContent).toContain("Rien n'a été enregistré");
    expect(sheet?.textContent).toContain('Écrivez M ou F.');
  });

  it('should never send again by itself when the network is cut, and say to check first', async () => {
    await pick('students.xlsx');
    send();
    server.expectOne(ADDRESS).error(new ProgressEvent('error'));
    await settle();
    expect(element.textContent).toContain(fr.people.import.unknown);
    server.expectNone(ADDRESS);
  });

  it('should say how many students were created, and ask nothing when leaving', async () => {
    await pick('students.xlsx');
    expect(fixture.componentInstance.canLeave()).not.toBe(true);
    send();
    server.expectOne(ADDRESS).flush({ created: 12 });
    await settle();
    expect(element.textContent).toContain('Étudiants créés : 12');
    expect(fixture.componentInstance.canLeave()).toBe(true);
  });
});
