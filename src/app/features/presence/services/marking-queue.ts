import { signal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { ApiFailure } from '@core/http/models/api-failure';
import { toApiFailure } from '@core/http/services/to-api-failure';
import { PresenceSheet } from '../models/presence-sheet';

/**
 * Envoie les pointages l'un après l'autre. Chaque réponse contient toute la feuille : si deux
 * partaient ensemble, la plus vieille pourrait arriver en dernier et effacer l'autre à l'écran.
 */
export class MarkingQueue {
  private readonly waiting = signal<ReadonlySet<number>>(new Set());
  private readonly refusal = signal<ApiFailure | null>(null);
  private last: Promise<void> = Promise.resolve();

  /** Les étudiants dont le changement n'est pas encore confirmé. */
  readonly pending = this.waiting.asReadonly();
  readonly failure = this.refusal.asReadonly();

  add(
    studentId: number,
    send: () => Observable<PresenceSheet>,
    done: (sheet: PresenceSheet) => void,
  ): Promise<void> {
    if (this.waiting().has(studentId)) {
      return this.last;
    }
    this.refusal.set(null);
    this.waiting.update((all) => new Set(all).add(studentId));
    this.last = this.last.then(async () => {
      try {
        done(await firstValueFrom(send()));
      } catch (error) {
        this.refusal.set(toApiFailure(error));
      } finally {
        this.waiting.update((all) => new Set([...all].filter((one) => one !== studentId)));
      }
    });
    return this.last;
  }
}
