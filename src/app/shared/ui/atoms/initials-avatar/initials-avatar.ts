import { Component, computed, input } from '@angular/core';
import { initialsOf } from './initials-of';

/** Les initiales d'une personne, car l'API ne donne pas de photo. Le nom complet s'écrit à côté. */
@Component({
  selector: 'app-initials-avatar',
  templateUrl: './initials-avatar.html',
  host: {
    class:
      'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-outline bg-surface font-title font-semibold text-content select-none',
    'aria-hidden': 'true',
  },
})
export class InitialsAvatar {
  readonly name = input.required<string>();

  protected readonly initials = computed(() => initialsOf(this.name()));
}
