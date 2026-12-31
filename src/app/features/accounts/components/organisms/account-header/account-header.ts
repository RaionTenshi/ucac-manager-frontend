import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ACCOUNT_STATE_LOOKS } from '@core/accounts/models/account-state-looks';
import { Account } from '@core/accounts/models/account';
import { LANGUAGE_NAMES } from '@shared/models/language';
import { fullNameOf } from '@shared/pipes/full-name-of';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { initialsOf } from '@shared/ui/atoms/initials-avatar/initials-of';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';

/** Le haut de la page d'un compte : à qui il est, et où il en est. Les actions se posent dedans. */
@Component({
  selector: 'app-account-header',
  imports: [FullNamePipe, Icon, RouterLink, StatusChip, TranslocoPipe],
  templateUrl: './account-header.html',
  host: { class: 'block rounded-card bg-primary p-6 text-on-primary shadow-card lg:p-8' },
})
export class AccountHeader {
  readonly account = input.required<Account>();

  protected readonly look = computed(() => ACCOUNT_STATE_LOOKS[this.account().state]);
  protected readonly initials = computed(() => initialsOf(fullNameOf(this.account())));
  protected readonly languageName = computed(() => LANGUAGE_NAMES[this.account().language]);
}
