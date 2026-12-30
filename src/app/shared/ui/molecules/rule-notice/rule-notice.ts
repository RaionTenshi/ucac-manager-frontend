import { Component, input } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';

/** Explique un refus : la règle, puis ce qui bloque. Lu tout de suite par un lecteur d'écran. */
@Component({
  selector: 'app-rule-notice',
  imports: [Icon],
  templateUrl: './rule-notice.html',
  host: {
    class: 'flex items-start gap-3 rounded-control border border-outline bg-surface p-4',
    role: 'alert',
  },
})
export class RuleNotice {
  /** Le message du serveur, montré tel quel. */
  readonly message = input.required<string>();
  /** Ce qui bloque, une ligne par élément. */
  readonly details = input<readonly { readonly message: string }[]>([]);
}
