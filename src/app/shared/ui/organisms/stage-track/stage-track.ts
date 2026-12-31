import { afterRenderEffect, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { StatusChip } from '../../atoms/status-chip/status-chip';
import { Stage } from './stage';

/**
 * Des étapes qui se suivent dans le temps. Sur un grand écran, elles vont de gauche à droite et
 * l'étape choisie se place au centre. Sur téléphone, la plus récente est en haut.
 */
@Component({
  selector: 'app-stage-track',
  imports: [StatusChip],
  templateUrl: './stage-track.html',
  host: { class: 'block' },
})
export class StageTrack {
  readonly label = input.required<string>();
  /** De la plus ancienne à la plus récente. */
  readonly stages = input.required<readonly Stage[]>();
  readonly selected = input.required<number | null>();

  readonly choose = output<number>();

  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  constructor() {
    afterRenderEffect(() => {
      const track = this.track().nativeElement;
      const chosen = track.querySelector<HTMLElement>(`[data-stage="${this.selected()}"]`);
      if (chosen) {
        // Seule la frise défile. `scrollIntoView` ferait aussi bouger la page.
        track.scrollLeft = chosen.offsetLeft - (track.clientWidth - chosen.offsetWidth) / 2;
      }
    });
  }
}
