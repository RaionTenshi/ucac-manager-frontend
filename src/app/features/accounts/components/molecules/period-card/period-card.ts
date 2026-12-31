import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { RolePeriod } from '../../../models/role-period';
import { BLOCKED_LOOK, PERIOD_STATE_LOOKS } from '../../../models/status-looks';
import { firstDayOf, lastDayOf } from '../../../services/period-days';

/** Un rôle tenu pendant un temps : ses dates et son état. Le titre et les boutons se posent dedans. */
@Component({
  selector: 'app-period-card',
  imports: [LocalDatePipe, StatusChip, TranslocoPipe],
  templateUrl: './period-card.html',
  host: { class: 'block h-full rounded-card bg-surface p-4 shadow-card' },
})
export class PeriodCard {
  readonly period = input.required<RolePeriod>();
  /** La raison d'un rôle bloqué en dépend. `null` : la page ne connaît pas l'état du compte. */
  readonly accountDeactivated = input<boolean | null>(null);

  /** Les dates disent « en cours », mais le rôle ne donne pas ses droits (ACC-14). */
  protected readonly blocked = computed(
    () => this.period().state === 'CURRENT' && !this.period().inForce,
  );
  protected readonly look = computed(() =>
    this.blocked() ? BLOCKED_LOOK : PERIOD_STATE_LOOKS[this.period().state],
  );
  protected readonly blockedKey = computed(() => {
    if (this.accountDeactivated()) {
      return 'accounts.period.accountDeactivated';
    }
    return this.period().staffOnly && this.accountDeactivated() === false
      ? 'accounts.period.noContract'
      : 'accounts.period.withoutRights';
  });
  protected readonly firstDay = computed(() => firstDayOf(this.period().start));
  protected readonly lastDay = computed(() => {
    const { end } = this.period();
    return end === null ? null : lastDayOf(end);
  });
}
