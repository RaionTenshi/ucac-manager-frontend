import { Component, input } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';

/** Une page qui n'a qu'un message, avec ce que l'utilisateur peut faire dessous. */
@Component({
  selector: 'app-message-page',
  imports: [Icon],
  templateUrl: './message-page.html',
  host: {
    class:
      'mx-auto flex min-h-96 max-w-xl flex-col items-center justify-center gap-5 p-6 text-center',
  },
})
export class MessagePage {
  readonly icon = input.required<IconName>();
  readonly title = input.required<string>();
  readonly message = input.required<string>();
}
