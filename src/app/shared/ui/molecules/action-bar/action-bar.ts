import { Component, input } from '@angular/core';

/** Une barre qui reste visible en bas d'une longue page : où on en est, et l'action à faire. */
@Component({
  selector: 'app-action-bar',
  templateUrl: './action-bar.html',
  host: {
    class:
      'sticky bottom-2 z-10 mt-6 flex flex-wrap items-center gap-3 rounded-card border border-outline bg-surface p-3 shadow-raised',
    role: 'region',
    '[attr.aria-label]': 'label()',
  },
})
export class ActionBar {
  /** Nom de la barre pour un lecteur d'écran. */
  readonly label = input.required<string>();
  readonly message = input.required<string>();
}
