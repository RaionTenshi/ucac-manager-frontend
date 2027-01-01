import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ApiFailure } from '@core/http/models/api-failure';
import fr from '../../../../../../../public/i18n/fr.json';
import { SessionChoices } from '../../../services/session-choices';
import { SessionForm, SessionFormValues } from './session-form';

describe('SessionForm', () => {
  const choices = {
    year: signal({ startDate: '2026-09-01', endDate: '2027-08-31' }),
    siteId: signal(1),
    canPickHosts: signal(false),
    canReadBuildings: signal(true),
    buildings: signal([]),
    hostOptions: () => [],
  } as unknown as SessionChoices;
  const failure: ApiFailure = {
    code: 'SESSION_OVERLAP',
    message: 'Déjà pris.',
    fallbackKey: 'errors.unexpected',
    requirement: 'PRG-10',
    details: [
      {
        field: 'sessions[1]',
        line: null,
        message: 'x',
        overlap: {
          otherActivity: 'Anglais',
          otherStart: '2027-03-08T08:00:00+01:00',
          otherEnd: '2027-03-08T10:00:00+01:00',
          who: 'null null',
        },
      },
    ],
  };
  let fixture: ComponentFixture<SessionForm>;
  let element: HTMLElement;
  const sent = vi.fn<(values: SessionFormValues) => void>();

  const text = () => element.textContent.replace(/\s+/g, ' ');
  function type(place: number, value: string): void {
    const field = element.querySelectorAll('input')[place];
    if (!field) {
      throw new Error(`Pas de champ ${place}`);
    }
    field.value = value;
    field.dispatchEvent(new Event('input'));
    TestBed.tick();
  }
  async function submit(): Promise<void> {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2027-01-01T10:00:00+01:00'), toFake: ['Date'] });
    sent.mockReset();
    TestBed.configureTestingModule({
      imports: [
        SessionForm,
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
        }),
      ],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(SessionForm);
    fixture.componentRef.setInput('task', 'plan');
    fixture.componentRef.setInput('mode', 'NONE');
    fixture.componentRef.setInput('choices', choices);
    fixture.componentInstance.save.subscribe(sent);
    element = fixture.nativeElement as HTMLElement;
    TestBed.tick();
    type(0, '2027-03-01');
    type(1, '08:00');
    type(2, '10:00');
  });

  afterEach(() => vi.useRealTimers());

  async function sendThreeWeeks(): Promise<void> {
    element.querySelector<HTMLInputElement>('input[type=checkbox]')?.click();
    TestBed.tick();
    type(4, '2027-03-15');
    await submit();
  }

  it('should send one session for each week', async () => {
    await sendThreeWeeks();
    expect(sent.mock.calls[0]?.[0].sessions.map((one) => one.start)).toEqual([
      '2027-03-01T08:00:00+01:00',
      '2027-03-08T08:00:00+01:00',
      '2027-03-15T08:00:00+01:00',
    ]);
  });

  it('should explain the refused day, and send the others once it is removed', async () => {
    await sendThreeWeeks();
    fixture.componentRef.setInput('failure', failure);
    TestBed.tick();
    expect(text()).toContain('lundi 8 mars 2027');
    expect(text()).toContain('Nom à compléter a déjà Anglais, de 08:00 à 10:00.');
    [...element.querySelectorAll('button')]
      .find((one) => one.textContent.includes('Enlever ces dates'))
      ?.click();
    fixture.componentRef.setInput('failure', null);
    TestBed.tick();
    await submit();
    expect(sent.mock.calls[1]?.[0].sessions).toHaveLength(2);
  });

  it('should refuse a time that has passed', async () => {
    type(0, '2026-12-31');
    await submit();
    expect(sent).not.toHaveBeenCalled();
    expect(text()).toContain('Ce moment est déjà passé');
  });

  it('should not let a lost answer be sent again', () => {
    fixture.componentRef.setInput('failure', {
      ...failure,
      code: null,
      message: null,
      details: [],
    });
    TestBed.tick();
    expect(element.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
  });
});
