import { Component, input, signal } from '@angular/core';
import { ModalDialog } from '@shared/directives/modal-dialog';
import { Button } from '../../atoms/button/button';
import { Icon } from '../../atoms/icon/icon';
import { NavigationItem } from '../../organisms/sidebar/navigation-item';
import { Sidebar } from '../../organisms/sidebar/sidebar';
import { TopBar } from '../../organisms/top-bar/top-bar';

/**
 * Le cadre des maquettes : menu à gauche, barre en haut, page au milieu. Sur téléphone, le menu
 * s'ouvre par-dessus la page. Sur un grand écran, le même bouton le montre ou le cache.
 */
@Component({
  selector: 'app-frame',
  imports: [Button, Icon, ModalDialog, Sidebar, TopBar],
  templateUrl: './app-frame.html',
  host: { class: 'block' },
})
export class AppFrame {
  readonly appName = input.required<string>();
  readonly sectionTitle = input.required<string>();
  readonly items = input.required<readonly NavigationItem[]>();
  readonly menuLabel = input.required<string>();
  readonly closeLabel = input.required<string>();
  readonly skipLabel = input.required<string>();

  protected readonly menuOpened = signal(false);
  protected readonly sidebarShown = signal(true);

  protected toggleSidebar(): void {
    this.sidebarShown.update((shown) => !shown);
  }
}
