import { Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { ActivityType } from '../../../models/activity-type';
import { needsOf } from '../../../services/type-needs';

/** Choisir le type d'une activité, en voyant ce qu'il demandera. */
@Component({
  selector: 'app-type-picker',
  imports: [Icon, TranslocoPipe],
  templateUrl: './type-picker.html',
  host: { class: 'block' },
})
export class TypePicker {
  readonly types = input.required<readonly ActivityType[]>();
  readonly value = input<number | null>(null);
  readonly choose = output<ActivityType>();

  protected readonly options = computed(() =>
    this.types().map((type) => ({ type, needs: needsOf(type.behaviour) })),
  );
}
