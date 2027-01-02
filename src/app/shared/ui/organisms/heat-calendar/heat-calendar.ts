import { Component, computed, input, output } from '@angular/core';
import { Button } from '../../atoms/button/button';
import { HEAT_CLASSES } from '../../atoms/heat-legend/heat-level';
import { Icon } from '../../atoms/icon/icon';
import { HeatMonth } from './heat-month';

/**
 * Une année où chaque jour est coloré selon ce qu'il contient. Un mois se montre en grand ; sur un
 * grand écran, tous les autres sont à côté, en petit.
 */
@Component({
  selector: 'app-heat-calendar',
  imports: [Button, Icon],
  templateUrl: './heat-calendar.html',
  host: { class: 'grid items-start gap-6 lg:grid-cols-2' },
})
export class HeatCalendar {
  readonly months = input.required<readonly HeatMonth[]>();
  /** « lun. », « mar. »... */
  readonly weekdays = input.required<readonly string[]>();
  readonly shownMonth = input.required<string>();
  readonly selectedDay = input<string | null>(null);
  readonly previousLabel = input.required<string>();
  readonly nextLabel = input.required<string>();
  /** Nomme le groupe des petits mois. */
  readonly yearLabel = input.required<string>();

  readonly chooseMonth = output<string>();
  readonly chooseDay = output<string>();

  protected readonly colors = HEAT_CLASSES;
  private readonly place = computed(() =>
    this.months().findIndex((one) => one.id === this.shownMonth()),
  );
  protected readonly month = computed(() => this.months()[this.place()] ?? null);
  protected readonly previous = computed(() => this.months()[this.place() - 1]?.id ?? null);
  protected readonly next = computed(() => this.months()[this.place() + 1]?.id ?? null);

  protected move(month: string | null): void {
    if (month) {
      this.chooseMonth.emit(month);
    }
  }
}
