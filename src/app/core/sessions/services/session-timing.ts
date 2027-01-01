import { Session, SessionState } from '../models/session';

const MINUTE_MS = 60_000;
const TIMED_STATES: readonly SessionState[] = ['PLANNED', 'RUNNING', 'HELD'];

/**
 * L'état d'une séance maintenant. Le serveur l'a donné au moment de la lecture : une page restée
 * ouverte doit voir la séance commencer, puis finir. Une séance ne revient jamais en arrière, même si
 * l'horloge de l'appareil retarde.
 */
export function stateAt(session: Session, now: Date): SessionState {
  if (!TIMED_STATES.includes(session.state)) {
    return session.state;
  }
  const time = now.getTime();
  const byClock: SessionState =
    time >= Date.parse(session.end)
      ? 'HELD'
      : time >= Date.parse(session.start)
        ? 'RUNNING'
        : 'PLANNED';
  return TIMED_STATES.indexOf(byClock) > TIMED_STATES.indexOf(session.state)
    ? byClock
    : session.state;
}

/** Combien de minutes avant un moment. Jamais moins de zéro. */
export function minutesUntil(moment: string, now: Date): number {
  return Math.max(0, Math.ceil((Date.parse(moment) - now.getTime()) / MINUTE_MS));
}

/** La séance en cours, sinon la prochaine. `null` s'il n'y en a pas. */
export function nextSessionOf(sessions: readonly Session[], now: Date): Session | null {
  const live = sessions
    .filter((one) => ['PLANNED', 'RUNNING'].includes(stateAt(one, now)))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return live[0] ?? null;
}
