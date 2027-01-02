export interface Countdown {
  /** « 4:32 ». */
  readonly text: string;
  /** Ce qui reste, de 100 à 0. */
  readonly percent: number;
  readonly over: boolean;
}

const MINUTE_SECONDS = 60;
/** On ouvre une signature pour 5, 10, 15 ou 30 minutes. */
const STEP_SECONDS = 5 * MINUTE_SECONDS;

/** La durée à dessiner quand on ne sait pas quand la signature s'est ouverte. */
export function likelyDuration(closesAt: string, firstSeen: Date): number {
  return Math.max(1, Math.ceil(secondsUntil(closesAt, firstSeen) / STEP_SECONDS)) * STEP_SECONDS;
}

/** Une indication seulement : c'est le serveur qui ferme la signature, avec sa propre horloge. */
export function countdownOf(closesAt: string, now: Date, duration: number): Countdown {
  const left = secondsUntil(closesAt, now);
  const seconds = String(left % MINUTE_SECONDS).padStart(2, '0');
  return {
    text: `${Math.floor(left / MINUTE_SECONDS)}:${seconds}`,
    percent: Math.min(100, (left / duration) * 100),
    over: left === 0,
  };
}

function secondsUntil(moment: string, now: Date): number {
  return Math.max(0, Math.ceil((Date.parse(moment) - now.getTime()) / 1000));
}
