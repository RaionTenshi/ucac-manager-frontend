import { DestroyRef, inject, Service, signal } from '@angular/core';

export interface ConfirmationText {
  /** Clé du texte : il reste ainsi juste après un changement de langue. */
  readonly key: string;
  readonly params: Readonly<Record<string, string>>;
}

/** Assez long pour lire une phrase courte. */
const VISIBLE_MS = 8000;

/** Le message court après une action réussie. Il survit à un changement de page. */
@Service()
export class Confirmation {
  private readonly shown = signal<ConfirmationText | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly text = this.shown.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** À appeler seulement après la réponse du serveur. */
  show(key: string, params: Readonly<Record<string, string>> = {}): void {
    clearTimeout(this.timer);
    this.shown.set({ key, params });
    this.timer = setTimeout(() => this.shown.set(null), VISIBLE_MS);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.shown.set(null);
  }
}
