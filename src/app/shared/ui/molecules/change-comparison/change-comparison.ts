import { Component, computed, input } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { ComparedLists } from './compared-items';

/** Avant et après, côte à côte. Ce qui change a un signe et un mot, pas seulement une couleur. */
@Component({
  selector: 'app-change-comparison',
  imports: [Icon],
  templateUrl: './change-comparison.html',
  host: { class: 'grid gap-4 sm:grid-cols-2' },
})
export class ChangeComparison {
  readonly lists = input.required<ComparedLists>();
  /** Textes déjà traduits. */
  readonly beforeLabel = input.required<string>();
  readonly afterLabel = input.required<string>();
  readonly removedLabel = input.required<string>();
  readonly addedLabel = input.required<string>();

  protected readonly sides = computed(() => [
    {
      title: this.beforeLabel(),
      items: this.lists().before,
      icon: 'minus' as const,
      word: this.removedLabel(),
      tone: 'text-danger',
    },
    {
      title: this.afterLabel(),
      items: this.lists().after,
      icon: 'plus' as const,
      word: this.addedLabel(),
      tone: 'text-success',
    },
  ]);
}
