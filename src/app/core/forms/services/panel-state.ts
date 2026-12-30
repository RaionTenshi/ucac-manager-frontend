import { signal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { ApiFailure } from '@core/http/models/api-failure';
import { toApiFailure } from '@core/http/services/to-api-failure';

/**
 * Le panneau ouvert par une page : lequel, s'il a une saisie à perdre, et où en est l'envoi.
 * Ce n'est pas un service partagé : chaque page crée le sien.
 */
export class PanelState<T> {
  private readonly opened = signal<T | null>(null);
  private readonly question = signal(false);
  private readonly sending = signal(false);
  private readonly refusal = signal<ApiFailure | null>(null);

  readonly current = this.opened.asReadonly();
  /** Vrai quand on demande : « Abandonner les changements ? » */
  readonly asking = this.question.asReadonly();
  readonly saving = this.sending.asReadonly();
  readonly failure = this.refusal.asReadonly();
  private readonly typed = signal(false);
  /** Vrai quand le formulaire a une saisie non enregistrée. */
  readonly dirty = this.typed.asReadonly();

  open(panel: T): void {
    this.reset();
    this.opened.set(panel);
  }

  /** Ferme, sauf si un envoi est en cours. Demande d'abord s'il y a une saisie à perdre. */
  requestClose(): void {
    if (this.sending()) {
      return;
    }
    if (this.dirty()) {
      this.question.set(true);
    } else {
      this.close();
    }
  }

  /** L'utilisateur vient de changer un champ : l'ancien refus ne parle plus de cette saisie. */
  edited(): void {
    this.typed.set(true);
    this.refusal.set(null);
  }

  keepEditing(): void {
    this.question.set(false);
  }

  close(): void {
    this.reset();
    this.opened.set(null);
  }

  /** Le bouton « retour » du navigateur ferme d'abord le panneau, au lieu de quitter la page. */
  canLeave(): boolean {
    if (this.opened() === null) {
      return true;
    }
    this.requestClose();
    return false;
  }

  /** Envoie une seule fois, même si le bouton est pressé deux fois. Un refus garde la saisie. */
  async run<R>(
    action: Observable<R>,
    done: (result: R) => void,
    refused: (failure: ApiFailure) => void = () => undefined,
  ): Promise<void> {
    if (this.sending()) {
      return;
    }
    this.sending.set(true);
    this.refusal.set(null);
    let result: R;
    try {
      result = await firstValueFrom(action);
    } catch (error) {
      const failure = toApiFailure(error);
      this.sending.set(false);
      this.refusal.set(failure);
      refused(failure);
      return;
    }
    this.close();
    done(result);
  }

  private reset(): void {
    this.typed.set(false);
    this.question.set(false);
    this.sending.set(false);
    this.refusal.set(null);
  }
}
