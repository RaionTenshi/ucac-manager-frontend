import { booleanAttribute, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { ModuleTitlePipe } from '../../../pipes/module-title-pipe';
import { ActivityLine } from '../../../services/activity-lines';
import { HoursBar } from '../hours-bar/hours-bar';

/** Une activité dans la liste. */
@Component({
  selector: 'app-activity-card',
  imports: [HoursBar, Icon, LocalNumberPipe, ModuleTitlePipe, RouterLink, TextLink, TranslocoPipe],
  templateUrl: './activity-card.html',
  host: { class: 'flex h-full flex-col rounded-card bg-surface p-5 shadow-card' },
})
export class ActivityCard {
  readonly line = input.required<ActivityLine>();
  /** Demande le droit de voir les heures. */
  readonly showsHours = input(false, { transform: booleanAttribute });

  protected readonly activity = computed(() => this.line().activity);

  protected readonly classNames = computed(() =>
    this.activity()
      .classes.map((one) => one.className)
      .join(', '),
  );
}
