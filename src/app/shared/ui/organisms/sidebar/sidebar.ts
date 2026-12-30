import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../../atoms/icon/icon';
import { NavigationItem } from './navigation-item';

/** Le menu bordeaux des maquettes. */
@Component({
  selector: 'app-sidebar',
  imports: [Icon, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  host: { class: 'block h-full overflow-y-auto bg-primary text-on-primary' },
})
export class Sidebar {
  readonly appName = input.required<string>();
  /** Nom de cette zone pour un lecteur d'écran. */
  readonly label = input.required<string>();
  readonly items = input.required<readonly NavigationItem[]>();

  /** Un lien a été choisi : sur téléphone, le menu se ferme. */
  readonly follow = output();
}
