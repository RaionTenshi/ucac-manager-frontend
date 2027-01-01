import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { of } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { Catalogue } from './catalogue';

const module = (id: number, title: string) => ({ id, title, titleEn: null, credits: null });

describe('Catalogue', () => {
  const answer = (url: string, withoutCredit: string | null): object => {
    if (url === '/api/teaching-units') {
      return { items: [], total: 0 };
    }
    return withoutCredit
      ? { items: [module(4, 'Algèbre'), module(5, 'Optique')], total: 95 }
      : { items: [module(4, 'Algèbre')], total: 145 };
  };
  let fixture: ComponentFixture<Catalogue>;
  let element: HTMLElement;
  let server: HttpTestingController;

  async function settle(): Promise<void> {
    for (let round = 0; round < 6; round++) {
      TestBed.tick();
      for (const call of server.match((request) => request.method === 'GET')) {
        call.flush(answer(call.request.url, call.request.params.get('withoutCredit')));
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  const button = (text: string) =>
    [...element.querySelectorAll('button')].filter((one) => one.textContent.trim() === text).at(-1);

  const credits = () => element.querySelector<HTMLInputElement>('dialog input[type=number]');

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    TestBed.configureTestingModule({
      imports: [
        Catalogue,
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
          useValue: { has: () => true, can: () => true, user: () => null },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: of(convertToParamMap({ view: 'modules', credits: 'missing' })),
          },
        },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Catalogue);
    element = fixture.nativeElement as HTMLElement;
    await settle();
  });

  const fillFirst = async (value: string) => {
    button('Modifier')?.closest('ul')?.querySelector('button')?.click();
    await settle();
    const field = credits();
    if (field) {
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    button('Enregistrer et passer au suivant')?.click();
    await settle();
  };

  it('should count the credits that are missing', () => {
    const bar = element.querySelector('app-segmented-bar')?.textContent ?? '';
    expect(bar).toContain('50');
    expect(bar).toContain('95');
  });

  it('should save the credits, then open the next module', async () => {
    await fillFirst('3');
    const call = server.expectOne({ method: 'PUT', url: '/api/modules/4' });
    expect(call.request.body).toEqual({ title: 'Algèbre', titleEn: null, credits: 3 });
    call.flush({ ...module(4, 'Algèbre'), credits: 3 });
    await settle();
    expect(element.querySelector<HTMLInputElement>('dialog input')?.value).toBe('Optique');
    expect(credits()?.value).toBe('');
  });

  it('should refuse a number that the API does not accept, without sending it', async () => {
    await fillFirst('61');
    server.expectNone({ method: 'PUT' });
    expect(element.querySelector('dialog')?.textContent).toContain('au plus 60');
  });

  it('should keep what was typed when the answer is lost, and not send it twice', async () => {
    await fillFirst('3');
    server.expectOne({ method: 'PUT' }).error(new ProgressEvent('error'));
    await settle();
    server.expectNone({ method: 'PUT' });
    expect(credits()?.value).toBe('3');
  });
});
