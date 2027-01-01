import { Component, computed, input, output } from '@angular/core';
import { TimeBlock } from '@shared/models/time-block';
import {
  hourMarks,
  hoursAround,
  inColumns,
  percentOf,
  PlacedBlock,
} from '../../molecules/time-block/block-columns';
import { TimeBlockCard } from '../../molecules/time-block/time-block-card';

/** La hauteur d'une rangée de blocs, en `rem`. */
const ROW_HEIGHT = 7;
/** La largeur d'une heure, en `rem` : assez pour lire « 08:00 – 09:00 ». */
const HOUR_WIDTH = 7.5;

/** Une ligne du dessin : une classe, et ses blocs du jour. */
export interface Lane {
  readonly id: string;
  readonly label: string;
  readonly blocks: readonly TimeBlock[];
}

/** Une ligne par classe, le temps de gauche à droite : on voit d'un coup qui est libre, et quand. */
@Component({
  selector: 'app-lane-view',
  imports: [TimeBlockCard],
  templateUrl: './lane-view.html',
  host: { class: 'block overflow-x-auto rounded-card bg-surface p-4 shadow-card' },
})
export class LaneView {
  readonly lanes = input.required<readonly Lane[]>();
  /** L'heure actuelle en minutes, ou `null` si ce jour n'est pas aujourd'hui. */
  readonly nowMinute = input<number | null>(null);
  /** Écrit à la place d'une ligne vide. */
  readonly emptyText = input.required<string>();

  readonly choose = output<number>();

  private readonly hours = computed(() => hoursAround(this.lanes().flatMap((one) => one.blocks)));
  protected readonly marks = computed(() => hourMarks(this.hours()));
  protected readonly width = computed(() => this.marks().length * HOUR_WIDTH);
  protected readonly rows = computed(() =>
    this.lanes().map((lane) => {
      const placed = inColumns(lane.blocks);
      const rows = Math.max(1, ...placed.map((one) => one.columns));
      return {
        ...lane,
        height: rows * ROW_HEIGHT,
        placed: placed.map((one) => this.place(one)),
      };
    }),
  );
  protected readonly nowLeft = computed(() => {
    const now = this.nowMinute();
    const left = now === null ? -1 : percentOf(now, this.hours());
    return left >= 0 && left <= 100 ? left : null;
  });

  private place({ block, column, columns }: PlacedBlock) {
    const left = percentOf(block.start, this.hours());
    return {
      block,
      left,
      width: percentOf(block.end, this.hours()) - left,
      top: (column / columns) * 100,
      height: 100 / columns,
    };
  }
}
