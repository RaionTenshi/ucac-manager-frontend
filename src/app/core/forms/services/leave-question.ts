import { signal } from '@angular/core';

/**
 * La question « Abandonner les changements ? » d'une page de saisie. Le routeur attend la réponse
 * avant de changer de page. Chaque page crée la sienne.
 */
export class LeaveQuestion {
  private reply: ((leave: boolean) => void) | null = null;
  private readonly open = signal(false);

  readonly asking = this.open.asReadonly();

  ask(): Promise<boolean> {
    // Une question déjà posée ne doit pas laisser l'ancienne navigation attendre pour toujours.
    this.reply?.(false);
    this.open.set(true);
    return new Promise((resolve) => (this.reply = resolve));
  }

  answer(leave: boolean): void {
    this.open.set(false);
    this.reply?.(leave);
    this.reply = null;
  }
}
