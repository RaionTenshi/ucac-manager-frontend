import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { BulletBar } from '@shared/ui/atoms/bullet-bar/bullet-bar';
import { Hours } from '../../../models/staff-hours';

/** Un nom, et ses heures faites face aux heures prévues. */
@Component({
  selector: 'app-hours-card',
  imports: [BulletBar, LocalNumberPipe, TranslocoPipe],
  templateUrl: './hours-card.html',
  host: { class: 'block' },
})
export class HoursCard {
  readonly name = input.required<string>();
  readonly hours = input.required<Hours>();
}
