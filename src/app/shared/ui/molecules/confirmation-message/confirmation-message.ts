import { Component, input, output } from '@angular/core';
import { Button } from '../../atoms/button/button';
import { Icon } from '../../atoms/icon/icon';

/** Confirme une action réussie. À montrer seulement après la réponse du serveur. */
@Component({
  selector: 'app-confirmation-message',
  imports: [Button, Icon],
  templateUrl: './confirmation-message.html',
  host: {
    class:
      'flex animate-rise items-center gap-3 rounded-card bg-surface p-3 shadow-raised motion-reduce:animate-none',
  },
})
export class ConfirmationMessage {
  readonly message = input.required<string>();
  /** Nom du bouton de fermeture, qui ne montre qu'une croix. */
  readonly closeLabel = input.required<string>();

  readonly dismiss = output();
}
