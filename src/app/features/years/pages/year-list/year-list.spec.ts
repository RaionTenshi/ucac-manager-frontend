import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { YearList } from './year-list';

describe('YearList', () => {
  let fixture: ComponentFixture<YearList>;
  let element: HTMLElement;
  let server: HttpTestingController;

  async function settle(): Promise<void> {
    for (let round = 0; round < 5; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        const open = { id: 12, startDate: '2026-09-01', endDate: '2027-08-31', state: 'OPEN' };
        call.flush(call.request.url === '/api/academic-years' ? [open] : []);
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
        YearList,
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

  it('should suggest the next year, and keep what was typed when the answer is lost', async () => {
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(YearList);
    element = fixture.nativeElement as HTMLElement;
    await settle();
    button('Créer 2027-2028')?.click();
    await settle();
    const dates = () => [...element.querySelectorAll<HTMLInputElement>('dialog input')];
    expect(dates().map((one) => one.value)).toEqual(['2027-09-01', '2028-08-31']);
    write(dates()[0], '2027-09-15');
    button('Enregistrer')?.click();
    await settle();
    const call = server.expectOne({ method: 'POST', url: '/api/academic-years' });
    expect(call.request.body).toEqual({ startDate: '2027-09-15', endDate: '2028-08-31' });
    call.error(new ProgressEvent('error'));
    await settle();
    server.expectNone({ method: 'POST' });
    expect(dates().map((one) => one.value)).toEqual(['2027-09-15', '2028-08-31']);
  });
});
