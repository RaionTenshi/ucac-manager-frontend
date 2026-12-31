import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ACCOUNT_STATE_LOOKS } from '@core/accounts/models/account-state-looks';
import { Account } from '@core/accounts/models/account';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';

/** Un compte dans une liste. Toute la carte l'ouvre. */
@Component({
  selector: 'app-account-card',
  imports: [FullNamePipe, Icon, InitialsAvatar, RouterLink, StatusChip, TranslocoPipe],
  templateUrl: './account-card.html',
  host: { class: 'block' },
})
export class AccountCard {
  readonly account = input.required<Account>();

  protected readonly look = computed(() => ACCOUNT_STATE_LOOKS[this.account().state]);
}
