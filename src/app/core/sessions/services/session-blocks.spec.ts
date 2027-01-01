import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import fr from '../../../../../public/i18n/fr.json';
import { Session, SessionState } from '../models/session';
import { SessionBlocks } from './session-blocks';

const session = (id: number, from: string, to: string, state: SessionState = 'PLANNED') =>
  ({
    id,
    state,
    day: '2027-01-12',
    startTime: from,
    endTime: to,
    start: `2027-01-12T${from}:00+01:00`,
    end: `2027-01-12T${to}:00+01:00`,
    activity: { name: 'Anglais', typeName: 'Cours', classNames: ['X1', 'X2'], module: null },
    hosts: [
      { personId: 1, firstName: 'Ada', lastName: 'Essai' },
      { personId: 2, firstName: null, lastName: null },
    ],
    reason: state === 'CANCELLED' ? 'Salle fermée' : null,
  }) as unknown as Session;

describe('SessionBlocks', () => {
  let blocks: SessionBlocks;
  const now = new Date('2027-01-12T08:30:00+01:00');

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
          preloadLangs: true,
        }),
      ],
    });
    blocks = TestBed.inject(SessionBlocks);
  });

  it('should show the running session in dark, with the time left', () => {
    const [running, next] = blocks.of(
      [session(1, '08:00', '10:00'), session(2, '10:00', '12:00')],
      now,
    );
    expect(running).toMatchObject({
      start: 480,
      end: 600,
      phase: 'running',
      highlighted: true,
      note: 'Encore 1 h 30',
      people: 'Ada Essai, Nom à compléter',
      audience: 'X1, X2',
    });
    expect(next).toMatchObject({ phase: 'upcoming', highlighted: false, note: null });
  });

  it('should have no dark block when several sessions run together', () => {
    const both = [session(1, '08:00', '10:00'), session(2, '08:00', '12:00')];
    expect(blocks.of(both, now).some((one) => one.highlighted)).toBe(false);
    expect(blocks.of(both.slice(1), now, false)[0]?.highlighted).toBe(false);
  });

  it('should say why a session is cancelled, and end a late one at midnight', () => {
    expect(blocks.of([session(1, '10:00', '12:00', 'CANCELLED')], now)[0]).toMatchObject({
      phase: 'cancelled',
      note: 'Motif : Salle fermée',
    });
    expect(blocks.of([session(1, '22:00', '00:00', 'HELD')], now)[0]?.end).toBe(1440);
  });

  it('should write a duration', () => {
    expect([45, 120, 65].map((one) => blocks.durationText(one))).toEqual([
      '45 min',
      '2 h',
      '1 h 05',
    ]);
  });
});
