import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { IMPORT_COLUMN_KEYS } from '../../../models/text-keys';
import { FaultySheet } from '../../../services/import-sheet';

/**
 * Une petite feuille Excel avec seulement les cases en faute. Le serveur ne renvoie pas ce qu'elles
 * contiennent : on montre la cause, pas la valeur (USR-13).
 */
@Component({
  selector: 'app-import-error-sheet',
  imports: [Icon, RuleNotice, TranslocoPipe],
  templateUrl: './import-error-sheet.html',
  host: { class: 'block' },
})
export class ImportErrorSheet {
  readonly sheet = input.required<FaultySheet>();

  protected readonly columnKeys = IMPORT_COLUMN_KEYS;
}
