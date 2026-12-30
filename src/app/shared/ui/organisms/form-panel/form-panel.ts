import { booleanAttribute, Component, input, output } from '@angular/core';
import { ModalDialog } from '@shared/directives/modal-dialog';
import { Button } from '../../atoms/button/button';
import { Icon } from '../../atoms/icon/icon';

let lastPanelNumber = 0;

/**
 * Le panneau d'un formulaire : tout l'écran sur téléphone, sur le côté sur un grand écran.
 * Le formulaire se pose dedans. Il reste affiché, et donc rempli, pendant la question.
 */
@Component({
  selector: 'app-form-panel',
  imports: [Button, Icon, ModalDialog],
  templateUrl: './form-panel.html',
  host: { '(window:beforeunload)': 'warnBeforeReload($event)' },
})
export class FormPanel {
  readonly heading = input.required<string>();
  readonly closeLabel = input.required<string>();
  readonly question = input.required<string>();
  readonly discardLabel = input.required<string>();
  readonly keepLabel = input.required<string>();
  /** Une saisie serait perdue si l'app se fermait. */
  readonly dirty = input(false, { transform: booleanAttribute });
  /** Montre la question « Abandonner les changements ? » */
  readonly asking = input(false, { transform: booleanAttribute });

  readonly dismiss = output();
  readonly discard = output();
  readonly keep = output();

  protected readonly headingId = `panel-${++lastPanelNumber}`;

  protected warnBeforeReload(event: Event): void {
    if (this.dirty()) {
      event.preventDefault();
    }
  }
}
