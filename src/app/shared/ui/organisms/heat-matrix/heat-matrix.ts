import { Component, input } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { HEAT_CLASSES } from '../../atoms/heat-legend/heat-level';
import { TextLink } from '../../atoms/text-link/text-link';
import { MatrixColumn, MatrixRow } from './heat-matrix-row';

/** Un tableau dont la couleur montre les points forts et faibles. La colonne des noms reste visible. */
@Component({
  selector: 'app-heat-matrix',
  imports: [RouterLink, TextLink],
  templateUrl: './heat-matrix.html',
  host: { class: 'block' },
})
export class HeatMatrix {
  readonly caption = input.required<string>();
  readonly rowHeading = input.required<string>();
  readonly columns = input.required<readonly MatrixColumn[]>();
  readonly rows = input.required<readonly MatrixRow[]>();
  /** Ce que veut dire une case vide, pour un lecteur d'écran. */
  readonly emptyCell = input.required<string>();
  /** Ajouté à l'adresse de chaque ligne. */
  readonly query = input<Params>({});

  protected readonly colors = HEAT_CLASSES;
}
