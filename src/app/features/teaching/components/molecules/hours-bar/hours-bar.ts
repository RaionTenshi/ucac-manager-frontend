import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { BulletBar } from '@shared/ui/atoms/bullet-bar/bullet-bar';
import { ActivityLine } from '../../../services/activity-lines';

/** Les heures d'une activité : le repère est le total annoncé (PRG-14). */
@Component({
  selector: 'app-hours-bar',
  imports: [BulletBar, LocalNumberPipe, TranslocoPipe],
  templateUrl: './hours-bar.html',
  host: { class: 'block' },
})
export class HoursBar {
  readonly line = input.required<ActivityLine>();
}
