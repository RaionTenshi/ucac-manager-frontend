import { Component, input } from '@angular/core';
import { Specialty } from '@core/school-structure/models/specialty';

/** Une spécialité, avec son sigle en très grand. */
@Component({
  selector: 'app-specialty-card',
  templateUrl: './specialty-card.html',
  host: { class: 'flex flex-col gap-2 rounded-card bg-surface p-5 shadow-card' },
})
export class SpecialtyCard {
  readonly specialty = input.required<Specialty>();
}
