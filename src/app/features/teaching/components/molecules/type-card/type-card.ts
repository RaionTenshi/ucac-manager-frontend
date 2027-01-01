import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { ActivityType } from '../../../models/activity-type';
import { needsOf } from '../../../services/type-needs';

/** Un type d'activité et ce qu'il demande. Les boutons se posent dedans. */
@Component({
  selector: 'app-type-card',
  imports: [Icon, TranslocoPipe],
  templateUrl: './type-card.html',
  host: { class: 'flex h-full flex-col rounded-card bg-surface p-5 shadow-card' },
})
export class TypeCard {
  readonly type = input.required<ActivityType>();
  protected readonly needs = computed(() => needsOf(this.type().behaviour));
}
