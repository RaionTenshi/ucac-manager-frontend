import { Component, computed, input } from '@angular/core';

/** Une barre remplie jusqu'à une valeur. Le chiffre s'écrit à côté. */
@Component({
  selector: 'app-progress-bar',
  templateUrl: './progress-bar.html',
  host: {
    class: 'block h-3 overflow-hidden rounded-full bg-track',
    role: 'meter',
    'aria-valuemin': '0',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'value()',
    '[attr.aria-valuetext]': 'valueText()',
    '[attr.aria-label]': 'label()',
  },
})
export class ProgressBar {
  readonly value = input.required<number>();
  readonly max = input.required<number>();
  /** Déjà traduits. */
  readonly label = input.required<string>();
  readonly valueText = input.required<string>();

  protected readonly percent = computed(() =>
    this.max() > 0 ? Math.min(Math.max(this.value() / this.max(), 0), 1) * 100 : 0,
  );
}
