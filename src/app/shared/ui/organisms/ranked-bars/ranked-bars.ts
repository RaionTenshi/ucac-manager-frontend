import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressBar } from '../../atoms/progress-bar/progress-bar';
import { TextLink } from '../../atoms/text-link/text-link';
import { RankedRow } from './ranked-row';

/** Des barres l'une sous l'autre, dans l'ordre donné, pour voir d'un coup d'œil qui est en bas. */
@Component({
  selector: 'app-ranked-bars',
  imports: [ProgressBar, RouterLink, TextLink],
  templateUrl: './ranked-bars.html',
  host: { class: 'block' },
})
export class RankedBars {
  readonly label = input.required<string>();
  readonly rows = input.required<readonly RankedRow[]>();
}
