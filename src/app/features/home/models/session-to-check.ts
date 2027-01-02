import { Session } from '@core/sessions/models/session';

/** Une séance finie dont les statuts ne sont pas encore définitifs. */
export interface SessionToCheck {
  readonly session: Session;
  /** À partir de là, plus rien ne change. */
  readonly finalAt: string;
}
