import { Component, computed, input } from '@angular/core';
import { placeSpans, Span } from './place-spans';

/**
 * Des périodes posées sur une même ligne du temps. Un côté sans date s'efface doucement. Un dessin
 * seulement : la page écrit aussi les dates en toutes lettres.
 */
@Component({
  selector: 'app-span-timeline',
  templateUrl: './span-timeline.html',
  host: { class: 'block' },
})
export class SpanTimeline {
  readonly spans = input.required<readonly Span[]>();
  /** Aujourd'hui, écrit « 2026-12-30 ». */
  readonly today = input.required<string>();
  readonly todayLabel = input.required<string>();

  protected readonly placed = computed(() => placeSpans(this.spans(), this.today()));
}
