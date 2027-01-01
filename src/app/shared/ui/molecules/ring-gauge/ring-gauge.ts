import { Component, computed, input } from '@angular/core';
import { GaugeRing, layoutRings } from './ring-layout';

const RING_COLORS = [
  { stroke: 'stroke-chart-1', dot: 'bg-chart-1' },
  { stroke: 'stroke-chart-2', dot: 'bg-chart-2' },
] as const;

/** Deux mesures comparées à un même total, en anneaux. Les nombres sont écrits à côté. */
@Component({
  selector: 'app-ring-gauge',
  templateUrl: './ring-gauge.html',
  host: { class: 'flex flex-wrap items-center gap-6' },
})
export class RingGauge {
  /** Ce que montre le dessin, déjà traduit. */
  readonly label = input.required<string>();
  readonly rings = input.required<readonly GaugeRing[]>();
  readonly max = input.required<number>();
  readonly maxLabel = input.required<string>();
  readonly maxText = input.required<string>();

  protected readonly drawn = computed(() =>
    layoutRings(this.rings(), this.max()).map((ring, place) => ({
      ...ring,
      color: RING_COLORS[place % RING_COLORS.length] ?? RING_COLORS[0],
    })),
  );
}
