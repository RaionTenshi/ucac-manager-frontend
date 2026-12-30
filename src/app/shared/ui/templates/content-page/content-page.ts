import { Component, input } from '@angular/core';

/** Une page de contenu : d'où l'on vient, le titre, l'action principale, puis le contenu. */
@Component({
  selector: 'app-content-page',
  templateUrl: './content-page.html',
  host: { class: 'mx-auto block w-full max-w-6xl p-4 lg:p-8' },
})
export class ContentPage {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
}
