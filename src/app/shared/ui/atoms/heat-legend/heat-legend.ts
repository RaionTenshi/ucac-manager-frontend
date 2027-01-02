import { Component, input } from '@angular/core';
import { HEAT_CLASSES, HEAT_LEVELS } from './heat-level';

/** Ce que veulent dire les couleurs, de la plus claire à la plus foncée. */
@Component({
  selector: 'app-heat-legend',
  templateUrl: './heat-legend.html',
  host: { class: 'flex flex-wrap items-center gap-2 text-content-muted' },
})
export class HeatLegend {
  /** « aucune heure » et « toutes les heures », déjà traduits. */
  readonly least = input.required<string>();
  readonly most = input.required<string>();

  protected readonly colors = HEAT_LEVELS.map((level) => HEAT_CLASSES[level]);
}
