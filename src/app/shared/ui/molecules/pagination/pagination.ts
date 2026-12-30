import { Component, input, output } from '@angular/core';
import { Button } from '../../atoms/button/button';
import { Icon } from '../../atoms/icon/icon';

/** « Précédent » et « Suivant » sous une longue liste. Rien ne s'affiche s'il n'y a qu'une page. */
@Component({
  selector: 'app-pagination',
  imports: [Button, Icon],
  templateUrl: './pagination.html',
  host: { class: 'block' },
})
export class Pagination {
  readonly label = input.required<string>();
  readonly previousLabel = input.required<string>();
  readonly nextLabel = input.required<string>();
  /** « Page 2 sur 14 », déjà traduit. */
  readonly positionText = input.required<string>();
  /** La première page est 0, comme dans l'API. */
  readonly page = input.required<number>();
  readonly pageCount = input.required<number>();

  readonly move = output<number>();
}
