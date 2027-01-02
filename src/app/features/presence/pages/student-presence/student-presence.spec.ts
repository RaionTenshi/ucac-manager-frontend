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
import { StudentPresence } from './student-presence';

const YEAR = { id: 3, startDate: '2026-09-01', endDate: '2027-08-31', state: 'OPEN' };
const ABSENCE = {
  sessionId: 7,
  activityName: 'Algèbre',
  moduleTitle: null,
  moduleTitleEn: null,
  start: '2027-01-11T08:00:00+01:00',
  end: '2027-01-11T10:00:00+01:00',
  sessionHours: 2,
  countedHours: 0,
  status: 'ABSENT',
};

describe('StudentPresence', () => {
  let situations: readonly string[];
  let personId: string | undefined;
  let records: readonly object[];
  let rate: number | null;
  let refused: boolean;
  let asked: string[];
  let fixture: ComponentFixture<StudentPresence>;
  let element: HTMLElement;

  const answerTo = (url: string) => {
    if (url.endsWith('/academic-years')) {
      return [YEAR];
    }
    if (url.endsWith('/me/children')) {
      return [{ personId: 9, firstName: 'Ada', lastName: 'Essai' }];
    }
    return {
      totals: {
        present: 3,
        late: 1,
        absent: records.length,
        justified: 2,
        countedHours: 12.5,
        sessionHours: 20,
        rate,
      },
      sessions: { items: records, page: 0, size: 100, total: records.length },
    };
  };

  async function open(): Promise<string> {
    const server = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StudentPresence);
    fixture.componentRef.setInput('personId', personId);
    element = fixture.nativeElement as HTMLElement;
    for (let round = 0; round < 6; round++) {
      TestBed.tick();
      for (const call of server.match(() => true)) {
        asked.push(call.request.url);
        if (call.request.url.endsWith('/progressions')) {
          call.flush(null, { status: 403, statusText: 'x' });
        } else if (refused && call.request.url.endsWith('/presence')) {
          const body = {
            code: 'RESOURCE_NOT_FOUND',
            message: 'Étudiant introuvable.',
            requirement: null,
            details: [],
          };
          call.flush(body, { status: 404, statusText: 'x' });
        } else {
          call.flush(answerTo(call.request.url));
        }
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
    return element.textContent.replace(/\s+/g, ' ');
  }

  beforeEach(() => {
    [situations, personId, records, rate] = [['STUDENT'], undefined, [ABSENCE], 80];
    [refused, asked] = [false, []];
    TestBed.configureTestingModule({
      imports: [
        StudentPresence,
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
          provide: SchoolClock,
          useValue: { now: signal(new Date('2027-01-12T09:00:00+01:00')) },
        },
        {
          provide: CurrentAccount,
          useValue: { user: () => ({ personId: 5, situations }), has: () => false },
        },
      ],
    });
  });

  it('should show the hours of the student, and mark an absence without color alone', async () => {
    const text = await open();
    expect(text).toContain('12,5');
    expect(text).toContain('Taux de présence : 80');
    const day = element.querySelector('app-heat-calendar button[aria-pressed="false"]');
    expect(day?.getAttribute('aria-label')).toContain('absences : 1');
    expect(day?.querySelector('app-icon')).not.toBeNull();
  });

  it('should say the rate is unknown, never zero', async () => {
    [records, rate] = [[], null];
    const text = await open();
    expect(text).toContain('inconnu');
    expect(text).not.toContain('0 %');
    expect(text).toContain("Aucune présence n'est enregistrée");
  });

  it('should open the first child of a parent', async () => {
    situations = ['PARENT'];
    expect(await open()).toContain('Ada Essai');
    expect(asked).toContain('/api/students/9/presence');
  });

  it('should show why the server refuses', async () => {
    [personId, refused] = ['42', true];
    expect(await open()).toContain('Étudiant introuvable.');
  });
});
