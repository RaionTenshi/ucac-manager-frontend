import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalTitlePipe } from '@shared/pipes/local-title-pipe';
import { TeachingUnit } from '../../../models/teaching-unit';

/** Une UE du catalogue avec ses modules. Les boutons se posent dedans. */
@Component({
  selector: 'app-unit-card',
  imports: [LocalTitlePipe, TranslocoPipe],
  templateUrl: './unit-card.html',
  host: { class: 'flex h-full flex-col rounded-card bg-surface p-5 shadow-card' },
})
export class UnitCard {
  readonly unit = input.required<TeachingUnit>();
}
