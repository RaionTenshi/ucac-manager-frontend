import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { SchoolClass } from '@core/school-structure/models/school-class';

/** Une classe : niveau, cycle, spécialités, et la promotion qui s'y trouve. Les boutons se posent dedans. */
@Component({
  selector: 'app-class-card',
  imports: [StatusChip, TranslocoPipe],
  templateUrl: './class-card.html',
  host: { class: 'block rounded-card bg-surface p-4 shadow-card' },
})
export class ClassCard {
  readonly schoolClass = input.required<SchoolClass>();
  /** Le nom de la promotion, ou `null` si la classe est vide. */
  readonly promotionName = input.required<string | null>();
}
