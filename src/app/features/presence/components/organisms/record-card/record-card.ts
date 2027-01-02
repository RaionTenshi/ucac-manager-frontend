import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { PresenceRecord } from '@core/presence/models/presence-record';
import { PRESENCE_STATUS_LOOKS } from '@core/presence/models/presence-status';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { LocalTitlePipe } from '@shared/pipes/local-title-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { OwnSignature } from '../../../models/own-presence';
import { SignatureCards } from '../../molecules/signature-cards/signature-cards';

/** Une séance finie pour un étudiant : son statut, les heures comptées, et ses signatures. */
@Component({
  selector: 'app-record-card',
  imports: [
    Button,
    LocalNumberPipe,
    LocalTitlePipe,
    RouterLink,
    RuleNotice,
    SignatureCards,
    Skeleton,
    StatusChip,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './record-card.html',
  host: { class: 'block rounded-card bg-surface p-4 shadow-card' },
})
export class RecordCard {
  readonly record = input.required<PresenceRecord>();
  /** Le jour, quand la liste mélange plusieurs jours. */
  readonly day = input('');
  readonly opened = input(false, { transform: booleanAttribute });
  /** `null` tant qu'elles ne sont pas lues. */
  readonly signatures = input<readonly OwnSignature[] | null>(null);
  /** Pourquoi elles n'ont pas pu être lues. */
  readonly problem = input<string | null>(null);

  readonly toggleSignatures = output();

  protected readonly look = computed(() => PRESENCE_STATUS_LOOKS[this.record().status]);
}
