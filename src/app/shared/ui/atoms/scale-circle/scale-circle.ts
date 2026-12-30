import { Component, computed, input } from '@angular/core';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { layoutScaleCircle } from './scale-circle-layout';

/** Un rayon en mètres, dessiné à l'échelle, avec une barre qui donne la mesure. */
@Component({
  selector: 'app-scale-circle',
  imports: [LocalNumberPipe],
  templateUrl: './scale-circle.html',
  host: { class: 'block' },
})
export class ScaleCircle {
  readonly radiusMeters = input.required<number>();
  /** À donner quand plusieurs cercles se comparent : le plus grand rayon du groupe. */
  readonly largestRadiusMeters = input<number>();
  /** Ce que montre le dessin, déjà traduit, pour un lecteur d'écran. */
  readonly label = input.required<string>();

  protected readonly layout = computed(() =>
    layoutScaleCircle(this.radiusMeters(), this.largestRadiusMeters()),
  );
}
