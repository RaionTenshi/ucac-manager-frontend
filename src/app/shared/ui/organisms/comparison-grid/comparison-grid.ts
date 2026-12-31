import { Component, input, linkedSignal } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { SelectInput } from '../../atoms/select-input/select-input';
import { FormField } from '../../molecules/form-field/form-field';
import { Comparison } from './comparison';

/**
 * Comparer quelques éléments, critère par critère. Sur un téléphone, une seule colonne à la fois :
 * une liste en haut choisit laquelle.
 */
@Component({
  selector: 'app-comparison-grid',
  imports: [FormField, Icon, SelectInput],
  templateUrl: './comparison-grid.html',
  host: { class: 'block' },
})
export class ComparisonGrid {
  readonly comparison = input.required<Comparison>();
  /** De quoi parle la grille, pour un lecteur d'écran. */
  readonly caption = input.required<string>();
  readonly rowHeading = input.required<string>();
  /** Le nom de la liste qui choisit la colonne, sur un téléphone. */
  readonly columnLabel = input.required<string>();
  readonly emptyCell = input.required<string>();

  protected readonly shownColumn = linkedSignal<number>(() => {
    this.comparison();
    return 0;
  });

  protected showColumn(place: string): void {
    this.shownColumn.set(Number(place));
  }
}
