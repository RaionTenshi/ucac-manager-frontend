import { booleanAttribute, Component, input, output } from '@angular/core';
import { Button } from '../../atoms/button/button';
import { Icon } from '../../atoms/icon/icon';

/** Un contenu n'a pas pu être chargé : ce qui s'est passé, et un bouton pour réessayer. */
@Component({
  selector: 'app-error-state',
  imports: [Button, Icon],
  templateUrl: './error-state.html',
  host: { class: 'flex flex-col items-center gap-4 px-4 py-10 text-center', role: 'alert' },
})
export class ErrorState {
  readonly message = input.required<string>();
  readonly retryLabel = input.required<string>();
  readonly retrying = input(false, { transform: booleanAttribute });

  readonly retry = output();
}
