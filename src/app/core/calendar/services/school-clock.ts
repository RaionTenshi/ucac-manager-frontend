import { DestroyRef, inject, Service, signal } from '@angular/core';

const REFRESH_MS = 30_000;

/** L'heure qui avance. Les écrans qui montrent « maintenant » se mettent à jour tout seuls. */
@Service()
export class SchoolClock {
  private readonly moment = signal(new Date());

  readonly now = this.moment.asReadonly();

  constructor() {
    const timer = setInterval(() => this.moment.set(new Date()), REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
