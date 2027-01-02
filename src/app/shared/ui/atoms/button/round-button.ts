import { booleanAttribute, Component, input } from '@angular/core';

/** Le très grand bouton rond d'une page qui n'a qu'une seule action. */
@Component({
  selector: 'button[appRoundButton]',
  templateUrl: './round-button.html',
  host: {
    type: 'button',
    class:
      'relative grid aspect-square cursor-pointer place-items-center rounded-full bg-primary p-6 text-center font-title text-3xl font-bold text-on-primary shadow-raised focus-visible:outline-4 focus-visible:outline-offset-8 focus-visible:outline-primary disabled:cursor-not-allowed',
    '[class.opacity-60]': 'disabled()',
    '[disabled]': 'disabled() || busy()',
    '[attr.aria-busy]': 'busy()',
  },
})
export class RoundButton {
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Des ondes partent du bouton pendant que l'action est en cours. */
  readonly busy = input(false, { transform: booleanAttribute });
}
