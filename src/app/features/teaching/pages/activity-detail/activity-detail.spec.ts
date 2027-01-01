import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { CurrentAccount } from '@core/auth/services/current-account';
import { API_BASE_URL } from '@core/config/api-base-url';
import fr from '../../../../../../public/i18n/fr.json';
import { ActivityDetail } from './activity-detail';

describe('ActivityDetail', () => {
  const behaviour = {
    withModule: false,
    inGroups: false,
    withCompany: false,
    withCost: false,
    grantedBudgetRequired: false,
    presenceMode: 'NONE',
  };
  const activity = {
    id: 5,
    name: 'Rencontre PDD',
    type: { id: 1, name: 'PDD', behaviour, defence: false },
    site: { id: 1, name: 'Douala' },
    classes: [
      {
        placementId: 4,
        className: 'X1',
        promotionId: 7,
        promotionName: 'P1',
        departmentId: 1,
        academicYearId: 3,
      },
    ],
    groups: [],
    companies: [],
    module: null,
    plannedHours: null,
    archived: false,
  };
  const hours = { announced: null, planned: 8, doneForStudents: 4, doneForStaff: 6 };
  let year = 'OPEN';
  let refused: number | null = null;
  let fixture: ComponentFixture<ActivityDetail>;
  let element: HTMLElement;
  let server: HttpTestingController;

  const answerTo = (url: string): object => {
    switch (url) {
      case '/api/activities/5':
        return activity;
      case '/api/activities/5/hours':
        return hours;
      case '/api/activities/5/sessions':
        return { items: [], total: 0 };
      case '/api/academic-years':
        return [{ id: 3, startDate: '2026-09-01', endDate: '2027-08-31', state: year }];
      default:
        return [];
    }
  };

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(ActivityDetail);
    fixture.componentRef.setInput('activityId', '5');
    element = fixture.nativeElement as HTMLElement;
    for (let round = 0; round < 6; round++) {
      TestBed.tick();
      for (const call of server.match(() => true)) {
        if (refused !== null && call.request.url.endsWith('/participants')) {
          const code = refused === 403 ? 'ACCESS_DENIED' : 'X';
          call.flush(
            { code, message: 'Refus.', details: [] },
            { status: refused, statusText: 'x' },
          );
        } else {
          call.flush(answerTo(call.request.url));
        }
      }
      await new Promise((resolve) => setTimeout(resolve));
    }
    await fixture.whenStable();
  }

  beforeEach(() => {
    year = 'OPEN';
    refused = null;
    TestBed.configureTestingModule({
      imports: [
        ActivityDetail,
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
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  const text = () => element.textContent.replace(/\s+/g, ' ');

  it('should show two numbers, without rings, when no total is announced', async () => {
    await open();
    expect(element.querySelector('app-ring-gauge')).toBeNull();
    expect(text()).toContain('Planifié8 h');
    expect(text()).toContain('Heures du personnel : 6 h');
    expect(text()).toContain('Planifier des séances');
  });

  it('should change nothing in a closed year', async () => {
    year = 'CLOSED';
    await open();
    expect(text()).toContain('Cette année est fermée');
    expect(text()).not.toContain('Planifier des séances');
    expect(text()).not.toContain('Supprimer');
  });

  it('should hide participants to a host from long ago, and still show the rest', async () => {
    refused = 403;
    await open();
    expect(text()).toContain('Rencontre PDD');
    expect(text()).not.toContain('Participants');
    expect(text()).not.toContain('Refus.');
  });

  it('should offer to read participants again after a failure', async () => {
    refused = 500;
    await open();
    expect(text()).toContain('Réessayer');
  });
});
