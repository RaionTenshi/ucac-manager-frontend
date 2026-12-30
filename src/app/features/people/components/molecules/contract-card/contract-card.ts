import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { Contract } from '../../../models/contract';
import { CONTRACT_STATE_LOOKS, CONTRACT_TYPE_KEYS } from '../../../models/text-keys';
import {
  endsSoon,
  gapsOf,
  hasDateGap,
  terminationObstacleOf,
} from '../../../services/contract-rules';

/** Un contrat en toutes lettres : ses dates, ses conditions, ce qui manque et ce qu'on peut faire. */
@Component({
  selector: 'app-contract-card',
  imports: [Button, Icon, LocalDatePipe, LocalNumberPipe, StatusChip, TranslocoPipe],
  templateUrl: './contract-card.html',
  host: { class: 'block rounded-card bg-surface p-5 shadow-card' },
})
export class ContractCard {
  readonly contract = input.required<Contract>();
  /** Aujourd'hui, écrit « 2026-12-30 ». */
  readonly today = input.required<string>();
  readonly canUpdate = input(false, { transform: booleanAttribute });
  readonly canRenew = input(false, { transform: booleanAttribute });

  readonly renew = output();
  readonly editTerms = output();
  readonly completeDates = output();
  readonly terminate = output();

  protected readonly typeKey = computed(() => CONTRACT_TYPE_KEYS[this.contract().type]);
  protected readonly look = computed(() => CONTRACT_STATE_LOOKS[this.contract().state]);
  /** Une phrase entière par cas : coller des morceaux donnerait des phrases fausses. */
  protected readonly periodKey = computed(() => {
    const { type, startDate, endDate } = this.contract();
    if (endDate !== null) {
      return startDate === null ? 'people.contract.untilOnly' : 'people.contract.fromTo';
    }
    if (type === 'PERMANENT') {
      return startDate === null ? 'people.contract.noDate' : 'people.contract.noEnd';
    }
    return startDate === null ? 'people.contract.datesUnknown' : 'people.contract.endUnknown';
  });
  protected readonly incomplete = computed(() => gapsOf(this.contract()).length > 0);
  protected readonly datesMissing = computed(() => hasDateGap(this.contract()));
  protected readonly obstacle = computed(() => terminationObstacleOf(this.contract()));
  protected readonly endsSoon = computed(() => endsSoon(this.contract(), this.today()));
}
