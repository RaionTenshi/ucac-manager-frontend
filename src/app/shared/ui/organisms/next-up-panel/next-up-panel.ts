import { booleanAttribute, Component, input } from '@angular/core';

let lastPanelNumber = 0;

/** Le grand panneau sombre de l'accueil : ce qui vient ensuite, où, et dans combien de temps. */
@Component({
  selector: 'app-next-up-panel',
  templateUrl: './next-up-panel.html',
  host: {
    class: 'block rounded-card bg-primary p-6 text-on-primary shadow-card lg:p-8',
    role: 'group',
    '[attr.aria-labelledby]': 'headingId',
  },
})
export class NextUpPanel {
  /** Textes déjà traduits. « Prochaine séance » ou « En cours ». */
  readonly caption = input.required<string>();
  readonly name = input.required<string>();
  readonly when = input.required<string>();
  /** « Dans 45 min », ou « Encore 20 min ». */
  readonly countdown = input.required<string>();
  /** Où, et avec qui. */
  readonly details = input.required<readonly string[]>();
  /** Un petit point qui bat : c'est maintenant. */
  readonly live = input(false, { transform: booleanAttribute });

  protected readonly headingId = `next-up-${++lastPanelNumber}`;
}
