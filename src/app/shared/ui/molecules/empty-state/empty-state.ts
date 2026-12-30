import { Component, input } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';

/** Rien à montrer : un dessin, une phrase qui explique, et l'action à faire (le contenu posé dedans). */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  templateUrl: './empty-state.html',
  host: { class: 'flex flex-col items-center gap-4 px-4 py-10 text-center' },
})
export class EmptyState {
  readonly icon = input.required<IconName>();
  readonly message = input.required<string>();
}
