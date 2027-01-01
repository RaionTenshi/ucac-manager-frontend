import { Component, input, output } from '@angular/core';
import { Button } from '../../atoms/button/button';
import { Checkbox } from '../../atoms/checkbox/checkbox';
import { Icon } from '../../atoms/icon/icon';

export interface BoardItem {
  readonly id: number;
  readonly label: string;
  /** Il vient d'être déplacé, et ce n'est pas encore enregistré. */
  readonly moved: boolean;
}

export interface BoardColumn {
  /** `null` : ceux qui ne sont nulle part. */
  readonly id: number | null;
  readonly title: string;
  readonly countText: string;
  readonly items: readonly BoardItem[];
}

/** Des personnes rangées en colonnes. On coche, puis la page propose où les déplacer. */
@Component({
  selector: 'app-group-board',
  imports: [Button, Checkbox, Icon],
  templateUrl: './group-board.html',
  host: { class: 'grid gap-4 md:grid-cols-2 lg:grid-cols-3' },
})
export class GroupBoard {
  readonly columns = input.required<readonly BoardColumn[]>();
  readonly chosen = input.required<readonly number[]>();
  /** Sur un téléphone, une seule colonne à la fois : celle-ci. */
  readonly shownId = input.required<number | null>();
  /** Faux : on regarde, sans cases à cocher ni bouton. */
  readonly editable = input.required<boolean>();
  readonly movedLabel = input.required<string>();
  readonly emptyText = input.required<string>();
  /** Écrit « Modifier Groupe A ». */
  readonly editLabel = input.required<(title: string) => string>();

  readonly pick = output<number>();
  readonly edit = output<number>();
}
