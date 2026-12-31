import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ProgressBar } from '@shared/ui/atoms/progress-bar/progress-bar';
import { PromotionProgress } from '../../../services/result-rules';

/** Où en est une promotion : combien d'étudiants ont un résultat. Toute la carte s'ouvre. */
@Component({
  selector: 'app-promotion-progress-card',
  imports: [ProgressBar, RouterLink, TranslocoPipe],
  templateUrl: './promotion-progress-card.html',
  host: { class: 'block' },
})
export class PromotionProgressCard {
  readonly yearId = input.required<number>();
  readonly progress = input.required<PromotionProgress>();
}
