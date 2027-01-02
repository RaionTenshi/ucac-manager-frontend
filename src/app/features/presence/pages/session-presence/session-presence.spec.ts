import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { SessionPresence } from './session-presence';

const HOUR_MS = 3_600_000;
const student = (personId: number, lastName: string, suggested: string | null) => ({
  personId,
  lastName,
  firstName: null,
  matricule: null,
  signatures: [],
  suggested,
  status: null,
  justification: null,
});

describe('SessionPresence', () => {
  let fixture: ComponentFixture<SessionPresence>;
  let element: HTMLElement;
  let server: HttpTestingController;
  let endedHoursAgo: number;

  const sheet = () => {
    const end = Date.now() - endedHoursAgo * HOUR_MS;
    return {
      session: {
        id: 1,
        activity: {
          id: 2,
          name: 'Anglais',
          typeName: 'Cours',
          classNames: ['X1'],
          moduleTitle: null,
          moduleTitleEn: null,
          presenceMode: 'TEACHER',
          siteId: 1,
          siteName: 'Douala',
        },
        start: new Date(end - 2 * HOUR_MS).toISOString(),
        end: new Date(end).toISOString(),
        state: 'HELD',
        hosts: [{ personId: 3, firstName: 'Paul', lastName: null }],
        building: null,
        cancellation: null,
        description: null,
        signatures: [{ id: 1, number: 1, hours: 2, plannedStart: null, plannedEnd: null }],
      },
      openings: [
        {
          number: 1,
          openedAt: new Date(end - HOUR_MS).toISOString(),
          closesAt: new Date(end - HOUR_MS / 2).toISOString(),
        },
      ],
      students: [student(10, 'Abena', 'ABSENT'), student(11, 'Biyong', 'PRESENT')],
      toActOn: true,
    };
  };
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  };
  const open = async () => {
    fixture = TestBed.createComponent(SessionPresence);
    fixture.componentRef.setInput('sessionId', 1);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
    server
      .expectOne('/api/academic-years')
      .flush([{ id: 1, startDate: '2000-09-01', endDate: '2100-08-31', state: 'OPEN' }]);
    server.expectOne('/api/sessions/1/presence').flush(sheet());
    await settle();
  };
  const buttons = (text: string) =>
    [...element.querySelectorAll('button')].filter((one) => one.textContent?.trim() === text);
  const press = async (text: string) => {
    buttons(text)[0]?.click();
    await settle();
  };

  beforeEach(() => {
    endedHoursAgo = 1;
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
          preloadLangs: true,
        }),
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_BASE_URL, useValue: '/api' },
        {
          provide: CurrentAccount,
          useValue: { user: () => ({ personId: 3 }), has: () => false },
        },
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  it('should send only the status that changed, and keep it until the server confirms', async () => {
    await open();
    await press('Présent');
    expect(element.textContent).toContain('Changements à enregistrer : 1');
    await press('Enregistrer');
    const call = server.expectOne('/api/sessions/1/statuses');
    expect(call.request.body).toEqual({ students: [{ personId: 10, status: 'PRESENT' }] });
    call.flush(
      { code: 'PRESENCE_LOCKED', message: 'Trop tard.', requirement: 'PRS-06' },
      { status: 409, statusText: 'x' },
    );
    await settle();
    expect(element.textContent).toContain('Trop tard.');
    expect(element.textContent).toContain('Changements à enregistrer : 1');
  });

  it('should ask before leaving with unsaved statuses, and only then', async () => {
    await open();
    expect(await fixture.componentInstance.canLeave()).toBe(true);
    await press('Présent');
    const answer = fixture.componentInstance.canLeave();
    await settle();
    await press(fr.forms.keep);
    expect(await answer).toBe(false);
  });

  it('should let the host read only, once a day has passed', async () => {
    endedHoursAgo = 25;
    await open();
    expect(element.textContent).toContain('Les statuts sont définitifs.');
    expect(buttons('Présent')).toHaveLength(0);
  });
});
