import { Component, input, output } from '@angular/core';

const MOST_DOTS = 4;

export interface StripDay {
  readonly day: string;
  /** « lun. » */
  readonly weekday: string;
  /** « 12 » */
  readonly number: string;
  /** « lundi 12 janvier 2027, séances : 3 », pour un lecteur d'écran. */
  readonly description: string;
  readonly count: number;
  readonly isToday: boolean;
}

/** Les jours d'une semaine. Plus un jour est rempli, plus il a de points. */
@Component({
  selector: 'app-day-strip',
  templateUrl: './day-strip.html',
  host: { class: 'flex gap-0.5', role: 'group', '[attr.aria-label]': 'label()' },
})
export class DayStrip {
  readonly label = input.required<string>();
  readonly days = input.required<readonly StripDay[]>();
  readonly selected = input.required<string>();

  readonly choose = output<string>();

  protected dotsOf(day: StripDay): readonly number[] {
    return Array.from({ length: Math.min(day.count, MOST_DOTS) }, (_one, index) => index);
  }
}
