import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { YearClosing } from './year-closing';

describe('YearClosing', () => {
  let fixture: ComponentFixture<YearClosing>;
  let element: HTMLElement;
  let server: HttpTestingController;
  let state: string;
  let undecided: number;

  async function settle(): Promise<void> {
    for (let round = 0; round < 5; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        const { url } = call.request;
        if (url === '/api/academic-years') {
          call.flush([{ id: 12, startDate: '2026-09-01', endDate: '2027-08-31', state }]);
        } else if (url.endsWith('/closing-check')) {
          const student = {
            personId: 7,
            firstName: 'Amina',
            lastName: 'Abena',
            promotionName: 'X2031',
            placementId: 3,
            className: 'X1',
            reason: 'UNDECIDED',
          };
          call.flush({
            possible: undecided === 0,
            undecided,
            toConfirm: 0,
            unfinishedSessions: 0,
            students: { items: undecided > 0 ? [student] : [], total: undecided },
            evaluations: [],
          });
        } else {
          call.flush([]);
        }
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  async function open(missing: number): Promise<void> {
    undecided = missing;
    state = 'OPEN';
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(YearClosing);
    fixture.componentRef.setInput('yearId', '12');
    element = fixture.nativeElement as HTMLElement;
    await settle();
  }

  const button = (text: string) =>
    [...element.querySelectorAll('button')].filter((one) => one.textContent.trim() === text).at(-1);

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    TestBed.configureTestingModule({
      imports: [
        YearClosing,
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
        { provide: CurrentAccount, useValue: { has: () => true, can: () => true } },
      ],
    });
  });

  it('should name the only student who blocks the closing', async () => {
    await open(1);
    expect(element.textContent).toContain('Amina Abena');
    expect(element.textContent).toContain('Étudiants sans résultat\u00a0: 1');
    expect(button('Fermer 2026-2027')?.disabled).toBe(true);
  });

  it('should ask to understand before closing, and never send twice after a lost answer', async () => {
    await open(0);
    button('Fermer 2026-2027')?.click();
    await settle();
    expect(button("Fermer l'année")?.disabled).toBe(true);
    element.querySelector<HTMLInputElement>('dialog input[type=checkbox]')?.click();
    await settle();
    button("Fermer l'année")?.click();
    const call = server.expectOne({ method: 'POST', url: '/api/academic-years/12/close' });
    // Le serveur a fermé l'année, mais sa réponse s'est perdue.
    state = 'CLOSED';
    call.error(new ProgressEvent('error'));
    await settle();
    server.expectNone({ method: 'POST' });
    expect(element.textContent).toContain("L'année 2026-2027 est fermée");
    expect(element.querySelector('dialog')).toBeNull();
    expect(fixture.componentInstance.canLeave()).toBe(true);
  });
});
