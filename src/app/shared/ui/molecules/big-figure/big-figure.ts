import { Component, input } from '@angular/core';

/** Le nombre le plus important de la page, dans un panneau sombre. Le détail se pose dedans. */
@Component({
  selector: 'app-big-figure',
  templateUrl: './big-figure.html',
  host: { class: 'block rounded-card bg-primary p-6 text-on-primary shadow-card' },
})
export class BigFigure {
  /** Textes déjà traduits. */
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  /** Ce que veut dire le nombre : « sur 42 h de séances ». */
  readonly detail = input('');
}
