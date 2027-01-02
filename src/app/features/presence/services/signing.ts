import { inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CurrentPosition, PositionError } from '@core/device/services/current-position';
import { ApiFailure } from '@core/http/models/api-failure';
import { toApiFailure } from '@core/http/services/to-api-failure';
import { SignatureToSign } from '@core/presence/models/signature-to-sign';
import { Coordinates } from '@shared/models/coordinates';
import { SigningApi } from './signing-api';

/** Pourquoi la signature n'est pas faite, et ce qu'on peut faire. */
export interface SigningProblem {
  /** Le message du serveur, dans la langue de l'utilisateur, ou `null`. */
  readonly message: string | null;
  /** À traduire quand il n'y a pas de message. */
  readonly messageKey: string;
  /** L'aide : que faire maintenant ? */
  readonly adviceKey: string | null;
}

const ADVICE_KEYS: Readonly<Record<string, string>> = {
  OUTSIDE_RADIUS: 'presence.advice.tooFar',
  POSITION_MISSING: 'presence.advice.denied',
  SIGNATURE_NOT_OPEN: 'presence.advice.closed',
  MARKED_ABSENT_BY_HOST: 'presence.advice.markedAbsent',
  TOO_MANY_ATTEMPTS: 'presence.advice.tooMany',
};

/** Un appui sur « Je suis présent », du début à la réponse du serveur. À créer avec la page. */
export class Signing {
  private readonly api = inject(SigningApi);
  private readonly position = inject(CurrentPosition);

  private readonly running = signal(false);
  private readonly trouble = signal<SigningProblem | null>(null);
  private readonly done = signal<{ readonly id: number; readonly at: string } | null>(null);

  readonly busy = this.running.asReadonly();
  readonly problem = this.trouble.asReadonly();
  /** La dernière signature confirmée par le serveur. */
  readonly signed = this.done.asReadonly();

  /** Rend `true` quand le serveur a confirmé. Un deuxième appui pendant l'envoi ne fait rien. */
  async sign({ id, positionRequired }: SignatureToSign): Promise<boolean> {
    if (this.running()) {
      return false;
    }
    this.running.set(true);
    this.trouble.set(null);
    try {
      const position: Coordinates | null = positionRequired ? await this.position.read() : null;
      const at = await firstValueFrom(this.api.sign(id, position));
      this.done.set({ id, at });
      return true;
    } catch (error) {
      this.trouble.set(
        error instanceof PositionError
          ? positionProblem(error)
          : serverProblem(toApiFailure(error)),
      );
      return false;
    } finally {
      this.running.set(false);
    }
  }
}

function positionProblem({ problem }: PositionError): SigningProblem {
  return problem === 'denied'
    ? {
        message: null,
        messageKey: 'presence.positionDenied',
        adviceKey: 'presence.advice.denied',
      }
    : {
        message: null,
        messageKey: 'presence.positionUnavailable',
        adviceKey: 'presence.advice.unavailable',
      };
}

/** Sans code, la réponse s'est perdue : la signature est peut-être arrivée. */
function serverProblem({ code, message, fallbackKey }: ApiFailure): SigningProblem {
  return {
    message,
    messageKey: fallbackKey,
    adviceKey: code === null ? 'presence.advice.lost' : (ADVICE_KEYS[code] ?? null),
  };
}
