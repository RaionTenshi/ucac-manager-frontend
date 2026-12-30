import { NgTemplateOutlet } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { Segment } from './segment';

const SEGMENT_COLORS = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4'] as const;

/**
 * Un total coupé en parts, à leur vraie proportion. Appuyer sur une part filtre la liste ; appuyer
 * encore enlève le filtre. Les nombres sont écrits : la barre n'est qu'un dessin.
 */
@Component({
  selector: 'app-segmented-bar',
  imports: [Icon, NgTemplateOutlet],
  templateUrl: './segmented-bar.html',
  host: { class: 'block' },
})
export class SegmentedBar<T extends string> {
  readonly label = input.required<string>();
  readonly segments = input.required<readonly Segment<T>[]>();
  readonly selected = input.required<T | null>();

  /** La part choisie, ou `null` pour tout voir. */
  readonly choose = output<T | null>();

  protected colorOf(index: number): string {
    return SEGMENT_COLORS[index % SEGMENT_COLORS.length] ?? SEGMENT_COLORS[0];
  }
}
