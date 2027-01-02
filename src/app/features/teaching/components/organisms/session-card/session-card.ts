import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Session } from '@core/sessions/models/session';
import { SESSION_STATE_LOOKS } from '@core/sessions/models/session-state-looks';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { ProgressRing } from '@shared/ui/atoms/progress-ring/progress-ring';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { AvatarStack } from '@shared/ui/molecules/avatar-stack/avatar-stack';
import { PresenceCount } from '../../../models/presence-count';

/** Une séance dans une liste : quand, avec qui, et où elle en est. */
@Component({
  selector: 'app-session-card',
  imports: [
    AvatarStack,
    LocalDatePipe,
    ProgressRing,
    RouterLink,
    StatusChip,
    TextLink,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './session-card.html',
  host: {
    class: 'flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card bg-surface p-4 shadow-card',
  },
})
export class SessionCard {
  private readonly names = inject(FullNamePipe);

  readonly session = input.required<Session>();

  /** `null` : rien d'enregistré, ou pas le droit de le voir. On n'écrit surtout pas « 0 présent ». */
  readonly count = input<PresenceCount | null>(null);

  protected readonly percent = computed(() => {
    const count = this.count();
    return count && count.expected > 0 ? (count.attended / count.expected) * 100 : 0;
  });
  protected readonly look = computed(() => SESSION_STATE_LOOKS[this.session().state]);

  protected hostNames(): readonly string[] {
    return this.session().hosts.map((one) => this.names.transform(one));
  }
}
