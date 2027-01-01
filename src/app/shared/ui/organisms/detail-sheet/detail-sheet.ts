import { Component, input, output } from '@angular/core';
import { ModalDialog } from '@shared/directives/modal-dialog';
import { Button } from '../../atoms/button/button';
import { Icon } from '../../atoms/icon/icon';

let lastSheetNumber = 0;

/** Un détail à lire sans quitter la page : en bas sur un téléphone, à droite sur un grand écran. */
@Component({
  selector: 'app-detail-sheet',
  imports: [Button, Icon, ModalDialog],
  templateUrl: './detail-sheet.html',
})
export class DetailSheet {
  readonly heading = input.required<string>();
  readonly closeLabel = input.required<string>();

  readonly dismiss = output();

  protected readonly headingId = `sheet-${++lastSheetNumber}`;
}
