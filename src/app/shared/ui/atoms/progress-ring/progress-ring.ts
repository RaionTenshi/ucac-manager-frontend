import { Component, computed, input } from '@angular/core';

export type RingTone = 'surface' | 'panel';

const RING_TONES: Readonly<Record<RingTone, { readonly track: string; readonly arc: string }>> = {
  surface: { track: 'stroke-track', arc: 'stroke-chart-1' },
  panel: { track: 'stroke-chart-1', arc: 'stroke-on-primary' },
};

/** Un anneau rempli d'une part, autour de ce qu'on pose dedans. Le nombre s'écrit toujours au milieu. */
@Component({
  selector: 'app-progress-ring',
  templateUrl: './progress-ring.html',
  host: { class: 'relative grid place-items-center' },
})
export class ProgressRing {
  /** De 0 à 100. */
  readonly percent = input.required<number>();
  /** `panel` : posé sur le panneau sombre. */
  readonly tone = input<RingTone>('surface');

  protected readonly colors = computed(() => RING_TONES[this.tone()]);
}
