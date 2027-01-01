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

/** La hauteur d'une heure, en `rem`. */
const HOUR_HEIGHT = 5;
/** En dessous, en `rem`, le nom d'un bloc ne se lit plus. */
const BLOCK_WIDTH = 7.5;

export interface CanvasDay {
  readonly day: string;
  /** « lun. 12 » */
  readonly label: string;
  readonly isToday: boolean;
}

/** Sept jours côte à côte. Chaque bloc est posé à son heure, et sa hauteur suit sa durée. */
@Component({
  selector: 'app-week-canvas',
  imports: [TimeBlockCard],
  templateUrl: './week-canvas.html',
  host: { class: 'block overflow-x-auto rounded-card bg-surface p-4 shadow-card' },
})
export class WeekCanvas {
  readonly days = input.required<readonly CanvasDay[]>();
  readonly blocks = input.required<readonly TimeBlock[]>();
  readonly nowMinute = input.required<number>();

  readonly choose = output<number>();

  private readonly hours = computed(() => hoursAround(this.blocks()));
  protected readonly marks = computed(() => hourMarks(this.hours()));
  protected readonly height = computed(() => this.marks().length * HOUR_HEIGHT);
  protected readonly columns = computed(() =>
    this.days().map((day) => {
      const placed = inColumns(this.blocks().filter((one) => one.day === day.day));
      return {
        ...day,
        minWidth: Math.max(1, ...placed.map((one) => one.columns)) * BLOCK_WIDTH,
        placed: placed.map((one) => this.place(one)),
      };
    }),
  );
  protected readonly nowTop = computed(() => {
    const top = percentOf(this.nowMinute(), this.hours());
    return top >= 0 && top <= 100 ? top : null;
  });

  private place({ block, column, columns }: PlacedBlock) {
    const top = percentOf(block.start, this.hours());
    return {
      block,
      top,
      height: percentOf(block.end, this.hours()) - top,
      left: (column / columns) * 100,
      width: 100 / columns,
    };
  }
}
