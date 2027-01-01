import { Component, computed, input, output } from '@angular/core';
import { TimeBlock } from '@shared/models/time-block';
import { TimeBlockCard } from '../../molecules/time-block/time-block-card';
import { dayEntriesOf } from './day-entries';

const HOUR_MINUTES = 60;
/** La hauteur d'une heure, en `rem`. */
const HOUR_HEIGHT = 4;

/** Une journée de haut en bas. Un bloc de 4 heures est plus haut qu'un bloc d'une heure. */
@Component({
  selector: 'app-day-ribbon',
  imports: [TimeBlockCard],
  templateUrl: './day-ribbon.html',
  host: { class: 'block' },
})
export class DayRibbon {
  readonly label = input.required<string>();
  /** Les blocs d'un seul jour. */
  readonly blocks = input.required<readonly TimeBlock[]>();
  /** L'heure actuelle en minutes, ou `null` si ce jour n'est pas aujourd'hui. */
  readonly nowMinute = input<number | null>(null);
  readonly nowLabel = input.required<string>();
  /** Écrit une durée libre. `null` : les blocs sont à plusieurs personnes, personne n'est libre. */
  readonly freeText = input.required<((minutes: number) => string) | null>();

  readonly choose = output<number>();

  protected readonly entries = computed(() =>
    dayEntriesOf(this.blocks(), this.nowMinute()).filter(
      (one) => one.kind !== 'free' || this.freeText() !== null,
    ),
  );

  protected heightOf(block: TimeBlock): number {
    return ((block.end - block.start) / HOUR_MINUTES) * HOUR_HEIGHT;
  }
}
