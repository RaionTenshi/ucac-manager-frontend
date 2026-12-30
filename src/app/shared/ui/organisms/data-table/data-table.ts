import { Component, input } from '@angular/core';

/**
 * Un tableau aux couleurs de l'app. La page pose dedans ses lignes : des `tr[appTableRow]` avec des
 * `td[appTableCell]`. S'il est trop large, il défile dans son cadre, pas toute la page.
 */
@Component({
  selector: 'app-data-table',
  templateUrl: './data-table.html',
  host: { class: 'block' },
})
export class DataTable {
  /** De quoi parle le tableau, pour un lecteur d'écran. */
  readonly caption = input.required<string>();
  readonly columns = input.required<readonly string[]>();
}
