import { Component, input } from '@angular/core';
import { ProgressBar } from '../../atoms/progress-bar/progress-bar';

/** Le grand panneau sombre d'une période en cours : son nom, et où l'on en est. */
@Component({
  selector: 'app-period-panel',
  imports: [ProgressBar],
  templateUrl: './period-panel.html',
  host: {
    class: 'block rounded-card bg-primary p-6 text-on-primary shadow-card lg:p-8',
    role: 'group',
    '[attr.aria-label]': 'caption() + " " + name()',
  },
})
export class PeriodPanel {
  /** Textes déjà traduits. */
  readonly caption = input.required<string>();
  readonly name = input.required<string>();
  readonly progressLabel = input.required<string>();
  readonly progressText = input.required<string>();
  readonly dates = input.required<string>();
  readonly value = input.required<number>();
  readonly max = input.required<number>();
}
