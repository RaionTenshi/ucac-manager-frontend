import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';

/** Un raccourci vers une partie de l'app. Toute la carte s'ouvre d'un appui. */
@Component({
  selector: 'app-shortcut-card',
  imports: [Icon, RouterLink],
  templateUrl: './shortcut-card.html',
  host: { class: 'block' },
})
export class ShortcutCard {
  readonly icon = input.required<IconName>();
  readonly label = input.required<string>();
  readonly description = input.required<string>();
  readonly link = input.required<string>();
}
