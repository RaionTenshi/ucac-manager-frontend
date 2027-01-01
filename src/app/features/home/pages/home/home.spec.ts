import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { Home } from './home';

const session = (id: number, day: string, hour: string, state = 'PLANNED') => ({
  id,
  state,
  activity: {
    id: 1,
    name: `Cours ${id}`,
    typeName: 'Cours',
    presenceMode: 'NONE',
    classNames: ['X1'],
    siteId: 1,
    siteName: 'Douala',
    moduleTitle: null,
    moduleTitleEn: null,
  },
  start: `${day}T${hour}:00:00+01:00`,
  end: `${day}T${hour}:50:00+01:00`,
  description: null,
  hosts: [],
  building: null,
  signatures: [],
  cancellation: null,
});

describe('Home', () => {
  let situations: readonly string[];
  let soon: object[];
  let later: object[];
  let refuseSessions: boolean;
  let asked: string[];
  let element: HTMLElement;
  let fixture: ComponentFixture<Home>;

  async function open(): Promise<string> {
    const server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Home);
    element = fixture.nativeElement as HTMLElement;
    for (let round = 0; round < 5; round++) {
      TestBed.tick();
      for (const call of server.match(() => true)) {
        const { url, params } = call.request;
        asked.push(url);
        if (url.endsWith('/me/timetable')) {
          if (refuseSessions) {
            call.flush(null, { status: 500, statusText: 'x' });
          } else {
            call.flush(params.get('from') === '2027-01-12' ? soon : later);
          }
        } else if (url.endsWith('/academic-years')) {
          call.flush([{ id: 3, startDate: '2026-09-01', endDate: '2027-08-31', state: 'OPEN' }]);
        } else {
          call.flush([{ personId: 9, firstName: 'Ada', lastName: 'Essai' }]);
        }
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
    return element.textContent.replace(/\s+/g, ' ');
  }

  beforeEach(() => {
    situations = ['STUDENT'];
    [soon, later, asked] = [[], [], []];
    refuseSessions = false;
    TestBed.configureTestingModule({
      imports: [
        Home,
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
          provide: SchoolClock,
          useValue: { now: signal(new Date('2027-01-12T09:15:00+01:00')) },
        },
        {
          provide: CurrentAccount,
          useValue: {
            has: () => false,
            can: () => false,
            user: () => ({ personId: 5, firstName: 'Bo', situations }),
          },
        },
      ],
    });
  });

  it('should show the next session first, then the whole day', async () => {
    soon = [session(1, '2027-01-12', '08', 'HELD'), session(2, '2027-01-12', '10')];
    const text = await open();
    const panel = element.querySelector('app-next-up-panel');
    expect(panel?.textContent).toContain('Cours 2');
    expect(panel?.textContent).toContain('Dans 45 min');
    expect(element.querySelector('app-day-ribbon')?.textContent).toContain('Cours 1');
    expect(element.querySelector('app-period-panel')).toBeNull();
    expect(text).toContain('2026-2027');
  });

  it('should look further when the week is empty', async () => {
    later = [session(3, '2027-02-02', '08')];
    await open();
    expect(element.querySelector('app-next-up-panel')?.textContent).toContain('Cours 3');
    expect(element.querySelector('app-day-ribbon')).toBeNull();
  });

  it('should keep the school year when there is no session to come', async () => {
    await open();
    expect(element.querySelector('app-next-up-panel')).toBeNull();
    expect(element.querySelector('app-period-panel')).not.toBeNull();
  });

  it('should say that the sessions could not be read, and keep the rest', async () => {
    refuseSessions = true;
    expect(await open()).toContain('Réessayer');
    expect(element.querySelector('app-period-panel')).not.toBeNull();
  });

  it('should lead a parent to the timetable of each child, without asking for their own', async () => {
    situations = ['PARENT'];
    await open();
    expect(element.querySelector('a[href="/timetable/students/9"]')).not.toBeNull();
    expect(asked.some((url) => url.endsWith('/me/timetable'))).toBe(false);
  });
});
