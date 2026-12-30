import { Component, input } from '@angular/core';

/** Une page de contenu : d'où l'on vient, le titre, l'action principale, puis le contenu. */
@Component({
  selector: 'app-content-page',
  templateUrl: './content-page.html',
  host: { class: 'mx-auto block w-full max-w-6xl p-4 lg:p-8' },
})
export class ContentPage {
  /** `null` si la page écrit elle-même son grand titre, dans un panneau par exemple. */
  readonly title = input.required<string | null>();
  readonly subtitle = input<string | null>(null);
}
