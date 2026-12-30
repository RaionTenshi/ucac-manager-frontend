import { Component, input } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';

/** Les étapes d'une longue saisie, et où l'on en est. */
@Component({
  selector: 'app-step-trail',
  imports: [Icon],
  templateUrl: './step-trail.html',
  host: { class: 'block' },
})
export class StepTrail {
  readonly label = input.required<string>();
  readonly steps = input.required<readonly string[]>();
  /** La première étape est 0. */
  readonly current = input.required<number>();
}
