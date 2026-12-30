import { Component, input } from '@angular/core';

/** La barre du haut : le bouton du menu à gauche, le titre au milieu, le profil à droite. */
@Component({
  selector: 'app-top-bar',
  templateUrl: './top-bar.html',
  host: {
    class: 'grid min-h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 bg-surface px-3 lg:px-6',
  },
})
export class TopBar {
  readonly title = input.required<string>();
}
