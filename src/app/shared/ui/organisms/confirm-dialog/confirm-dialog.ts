import { booleanAttribute, Component, input, output } from '@angular/core';
import { ModalDialog } from '@shared/directives/modal-dialog';
import { Button } from '../../atoms/button/button';
import { ButtonVariant } from '../../atoms/button/button.variants';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';

let lastDialogNumber = 0;

/** Demande confirmation avant une action qui compte. Un refus se pose dedans. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [Button, Icon, ModalDialog],
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  /** Nomme l'élément concerné : « Supprimer le site Douala ? » */
  readonly heading = input.required<string>();
  /** Ce qui va se passer. */
  readonly message = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly cancelLabel = input.required<string>();
  /** `danger` pour ce qui retire quelque chose, `primary` pour le reste. */
  readonly variant = input<ButtonVariant>('danger');
  /** Le dessin du bouton qui confirme. */
  readonly icon = input<IconName>('trash');
  readonly pending = input(false, { transform: booleanAttribute });
  /** Bloque l'action et dit pourquoi, par exemple hors ligne. */
  readonly blockedReason = input<string | null>(null);

  readonly accept = output();
  readonly dismiss = output();

  protected readonly headingId = `confirm-${++lastDialogNumber}`;
  protected readonly messageId = `${this.headingId}-message`;
}
