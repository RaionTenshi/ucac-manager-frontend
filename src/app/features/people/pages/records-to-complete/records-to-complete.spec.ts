import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { RecordsToComplete } from './records-to-complete';

describe('RecordsToComplete', () => {
  let fixture: ComponentFixture<RecordsToComplete>;
  let element: HTMLElement;
  let server: HttpTestingController;
  let missing: Record<string, object[]>;
  const rights: readonly string[] = [PERMISSIONS.viewStudents, PERMISSIONS.updateStudents];

  async function answerReads(): Promise<void> {
    for (let round = 0; round < 4; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        const items = missing[String(call.request.params.get('missing'))] ?? [];
        call.flush({ items, total: items.length });
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(RecordsToComplete);
    element = fixture.nativeElement as HTMLElement;
    await answerReads();
  }

  beforeEach(() => {
    const holds = (permission: string) => rights.includes(permission);
    missing = { MATRICULE: [{ personId: 5, firstName: 'Amina', lastName: 'Abena' }] };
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
        { provide: CurrentAccount, useValue: { has: holds, can: holds } },
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  it('should only count what the user may see', async () => {
    await open();
    expect(element.querySelectorAll('app-gap-card')).toHaveLength(2);
    expect(element.textContent).toContain('Amina Abena');
  });

  it('should keep a refused matricule on its line, then drop the line once saved', async () => {
    await open();
    const field = element.querySelector<HTMLInputElement>('app-matricule-form input');
    const save = () => element.querySelector<HTMLButtonElement>('[type=submit]')?.click();
    if (field) {
      field.value = 'X30-005';
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    save();
    await answerReads();
    server
      .expectOne('/api/students/5/matricule')
      .flush(
        { code: 'MATRICULE_ALREADY_USED', message: 'Déjà utilisé.', details: [] },
        { status: 409, statusText: 'Conflict' },
      );
    await answerReads();
    expect(element.textContent).toContain('Déjà utilisé.');
    expect(field?.value).toBe('X30-005');

    save();
    await answerReads();
    missing = {};
    server.expectOne('/api/students/5/matricule').flush({ personId: 5, matricule: 'X30-005' });
    await answerReads();
    expect(element.textContent).toContain(fr.people.completion.done);
  });
});
