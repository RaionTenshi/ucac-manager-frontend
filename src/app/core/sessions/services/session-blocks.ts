import { inject, Service } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { PersonName } from '@shared/models/person-name';
import { BlockPhase, TimeBlock } from '@shared/models/time-block';
import { Session, SessionActivity, SessionState } from '../models/session';
import { SESSION_STATE_LOOKS } from '../models/session-state-looks';
import { minutesUntil, stateAt } from './session-timing';

const HOUR_MINUTES = 60;
const DAY_MINUTES = 24 * HOUR_MINUTES;
const PHASES: Readonly<Record<SessionState, BlockPhase>> = {
  PLANNED: 'upcoming',
  RUNNING: 'running',
  HELD: 'past',
  CANCELLED: 'cancelled',
  NOT_HELD: 'missed',
};

/** Prépare des séances pour un calendrier : leur place, leur état et leurs textes traduits. */
@Service()
export class SessionBlocks {
  private readonly transloco = inject(TranslocoService);

  /**
   * Une seule séance en cours peut être sombre. Quand il y en a plusieurs, ou quand la page a déjà un
   * panneau sombre, aucune ne l'est.
   */
  of(sessions: readonly Session[], now: Date, canHighlight = true): readonly TimeBlock[] {
    const running = sessions.filter((one) => stateAt(one, now) === 'RUNNING');
    return sessions.map((one) =>
      this.blockOf(one, now, canHighlight && running.length === 1 && running[0] === one),
    );
  }

  /** « 2 h », « 45 min » ou « 1 h 30 ». */
  durationText(minutes: number): string {
    const [hours, rest] = [Math.floor(minutes / HOUR_MINUTES), minutes % HOUR_MINUTES];
    if (hours === 0) {
      return this.text('timetable.minutes', { minutes: rest });
    }
    return rest === 0
      ? this.text('timetable.hours', { hours })
      : this.text('timetable.hoursMinutes', { hours, minutes: String(rest).padStart(2, '0') });
  }

  hostNames(session: Session): string {
    return session.hosts.map((one) => this.nameOf(one)).join(', ');
  }

  private blockOf(session: Session, now: Date, highlighted: boolean): TimeBlock {
    const state = stateAt(session, now);
    const look = SESSION_STATE_LOOKS[state];
    const end = minuteOf(session.endTime);
    return {
      id: session.id,
      day: session.day,
      start: minuteOf(session.startTime),
      // Une fin à minuit s'écrit « 00:00 » : c'est la fin de ce jour, pas son début.
      end: end === 0 ? DAY_MINUTES : end,
      title: session.activity.name,
      times: `${session.startTime} – ${session.endTime}`,
      kind: session.activity.typeName,
      kindIcon: iconOf(session.activity),
      people: this.hostNames(session),
      audience: session.activity.classNames.join(', '),
      phase: PHASES[state],
      phaseText: this.text(look.key),
      phaseIcon: look.icon,
      phaseTone: look.tone,
      note:
        state === 'RUNNING'
          ? this.text('timetable.timeLeft', {
              time: this.durationText(minutesUntil(session.end, now)),
            })
          : session.reason && this.text('sessions.reasonGiven', { reason: session.reason }),
      highlighted,
    };
  }

  private nameOf({ firstName, lastName }: PersonName): string {
    return [firstName, lastName].filter(Boolean).join(' ') || this.text('common.nameMissing');
  }

  private text(key: string, params: Record<string, string | number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}

/** « 08:30 » donne 510. */
export function minuteOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * HOUR_MINUTES + minutes;
}

/** Le mot du type est écrit à côté : le dessin aide seulement l'œil à trier. */
function iconOf(activity: SessionActivity): TimeBlock['kindIcon'] {
  if (activity.module) {
    return 'chalkboard-teacher';
  }
  return activity.presenceMode === 'SELF_SIGNED' ? 'map-pin' : 'users-three';
}
