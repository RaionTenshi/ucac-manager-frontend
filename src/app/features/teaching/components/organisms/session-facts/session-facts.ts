import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Session } from '@core/sessions/models/session';
import { SessionBlocks } from '@core/sessions/services/session-blocks';
import { TimeBlock } from '@shared/models/time-block';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { ModuleTitlePipe } from '../../../pipes/module-title-pipe';

/** L'essentiel d'une séance, quand on appuie dessus dans un emploi du temps. */
@Component({
  selector: 'app-session-facts',
  imports: [ButtonLink, LocalDatePipe, ModuleTitlePipe, RouterLink, StatusChip, TranslocoPipe],
  templateUrl: './session-facts.html',
})
export class SessionFacts {
  private readonly blocks = inject(SessionBlocks);

  readonly session = input.required<Session>();
  readonly block = input.required<TimeBlock>();

  protected readonly hosts = computed(() => this.blocks.hostNames(this.session()));
}
