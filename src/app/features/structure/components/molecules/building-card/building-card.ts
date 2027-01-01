import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { ScaleCircle } from '@shared/ui/atoms/scale-circle/scale-circle';
import { Building } from '@core/school-structure/models/building';

/** Un bâtiment et sa zone de signature, à la même échelle que les autres du site. */
@Component({
  selector: 'app-building-card',
  imports: [Icon, LocalNumberPipe, ScaleCircle, TranslocoPipe],
  templateUrl: './building-card.html',
  host: { class: 'flex flex-col gap-3 rounded-card bg-surface p-5 shadow-card' },
})
export class BuildingCard {
  readonly building = input.required<Building>();
  /** Le plus grand rayon du site : les cercles se comparent alors à l'œil. */
  readonly largestRadius = input.required<number>();

  /** Assez de chiffres pour une position à 10 cm près. */
  protected readonly positionDecimals = 6;
}
