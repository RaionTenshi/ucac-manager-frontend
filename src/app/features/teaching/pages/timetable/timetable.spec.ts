import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { CurrentAccount } from '@core/auth/services/current-account';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { Timetable } from './timetable';

const session = (id: number, day: string) => ({
  id,
  state: 'PLANNED',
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
  start: `${day}T08:00:00+01:00`,
  end: `${day}T10:00:00+01:00`,
  description: null,
  hosts: [],
  building: null,
  signatures: [],
  cancellation: null,
});

describe('Timetable', () => {
  let situations: readonly string[];
  let rights: readonly string[];
  let params: Record<string, string>;
  let week: object[];
  let later: object[];
  let tooLarge: boolean;
  let asked: string[];
  let element: HTMLElement;
  let fixture: ComponentFixture<Timetable>;

  const answerTo = (url: string, from: string | null): object => {
    if (url.endsWith('/overlaps')) {
      return [
        {
          sessionId: 1,
          otherActivity: 'Physique',
          otherStart: '2027-01-12T09:00:00+01:00',
          otherEnd: '2027-01-12T11:00:00+01:00',
          who: 'null null',
        },
      ];
    }
    if (url.endsWith('/timetable')) {
      return from === '2027-01-11' ? week : later;
    }
    if (url.endsWith('/me/children')) {
      return [{ personId: 9, firstName: 'Ada', lastName: 'Essai' }];
    }
    return [];
  };

  async function open(): Promise<string> {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { queryParamMap: of(convertToParamMap(params)) },
    });
    const server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Timetable);
    element = fixture.nativeElement as HTMLElement;
    for (let round = 0; round < 5; round++) {
      TestBed.tick();
      for (const call of server.match(() => true)) {
        const { url, params: query } = call.request;
        asked.push(`${url}?${query.toString()}`);
        if (tooLarge && url.endsWith('/timetable')) {
          call.flush(
            { code: 'TIMETABLE_TOO_LARGE', message: 'Trop de séances.', details: [] },
            { status: 422, statusText: 'x' },
          );
        } else {
          call.flush(answerTo(url, query.get('from')));
        }
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
    return element.textContent.replace(/\s+/g, ' ');
  }

  beforeEach(() => {
    situations = ['STUDENT'];
    rights = [];
    params = {};
    week = [session(1, '2027-01-12')];
    later = [];
    tooLarge = false;
    asked = [];
    TestBed.configureTestingModule({
      imports: [
        Timetable,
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
          useValue: { now: signal(new Date('2027-01-12T07:15:00+01:00')) },
        },
        {
          provide: CurrentAccount,
          useValue: {
            has: (right: string) => rights.includes(right),
            can: (right: string) => rights.includes(right),
            user: () => ({ personId: 5, situations }),
          },
        },
      ],
    });
  });

  it('should show a student their own week, without the choice of a class', async () => {
    params = { of: 'class-15' };
    const text = await open();
    expect(text).toContain('Cours 1');
    expect(text).not.toContain("L'emploi du temps de");
    expect(asked).toContain('/api/me/timetable?from=2027-01-11&to=2027-01-17');
    expect(asked.some((url) => url.startsWith('/api/timetable'))).toBe(false);
  });

  it('should show a parent the timetable of their child', async () => {
    situations = ['PARENT'];
    expect(await open()).toContain('Ada Essai');
    expect(asked).toContain('/api/students/9/timetable?from=2027-01-11&to=2027-01-17');
  });

  it('should give the next session when the week is empty', async () => {
    week = [];
    later = [session(7, '2027-02-02')];
    const text = await open();
    expect(text).toContain('Aucune séance cette semaine');
    expect(text).toContain('La prochaine : Cours 7, mardi 2 février 2027 à 08:00.');
  });

  it('should warn about sessions at the same time, even when a name is missing', async () => {
    rights = ['ENSEIGNEMENT.VOIR_PLANNING'];
    params = { of: 'site-2' };
    const text = await open();
    expect(asked).toContain('/api/timetable?siteId=2&from=2027-01-11&to=2027-01-17');
    expect(text).toContain('Séances en même temps : 1');
    expect(text).toContain('Nom à compléter a déjà Physique, de 09:00 à 11:00.');
  });

  it('should ask for a smaller choice when there is too much to show', async () => {
    rights = ['ENSEIGNEMENT.VOIR_PLANNING'];
    params = { of: 'all' };
    tooLarge = true;
    const text = await open();
    expect(text).toContain('Trop de séances.');
    expect(text).toContain('Choisissez une classe, un département ou un site');
    expect(text).toContain("L'emploi du temps de");
  });
});
