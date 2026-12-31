import {
  Component,
  computed,
  DOCUMENT,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { calendarDayOf } from '@core/calendar/services/calendar-day';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { SpanTimeline } from '@shared/ui/organisms/span-timeline/span-timeline';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { PeriodCard } from '../../components/molecules/period-card/period-card';
import { AccountHeader } from '../../components/organisms/account-header/account-header';
import { DeactivationForm } from '../../components/organisms/deactivation-form/deactivation-form';
import { GiveRoleForm, RoleChoice } from '../../components/organisms/give-role-form/give-role-form';
import { RolePeriod, RolePeriodValues } from '../../models/role-period';
import { AccessRights } from '../../services/access-rights';
import { AccountApi } from '../../services/account-api';
import { InvitationApi } from '../../services/invitation-api';
import { isOpenPeriod, spansOf } from '../../services/period-reading';
import { RoleApi } from '../../services/role-api';

type AccountQuestion =
  | { readonly kind: 'endRole'; readonly period: RolePeriod; readonly both: boolean }
  | { readonly kind: 'reactivate' | 'sendAgain' };

/** C2 : où en est ce compte, et que peut faire cette personne ? */
@Component({
  selector: 'app-account-detail',
  imports: [
    AccountHeader,
    Breadcrumb,
    Button,
    ConfirmDialog,
    ContentPage,
    DeactivationForm,
    EmptyState,
    ErrorState,
    FormPanel,
    FullNamePipe,
    GiveRoleForm,
    Icon,
    PeriodCard,
    RouterLink,
    RuleNotice,
    Skeleton,
    SpanTimeline,
    TextLink,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './account-detail.html',
})
export class AccountDetail {
  private readonly api = inject(AccountApi);
  private readonly invitationApi = inject(InvitationApi);
  private readonly confirmation = inject(Confirmation);
  private readonly names = inject(FullNamePipe);
  private readonly transloco = inject(TranslocoService);
  private readonly location = inject(DOCUMENT).location;
  private readonly online = inject(NetworkStatus).online;
  protected readonly rights = inject(AccessRights);

  readonly accountId = input.required({ transform: numberAttribute });

  protected readonly today = calendarDayOf(new Date());
  private readonly accountRead = this.api.accountResource(this.accountId);
  protected readonly account = computed(() => valueOf(this.accountRead));
  protected readonly failure = computed(() => firstFailureOf([this.accountRead]));
  protected readonly name = computed(() => {
    const account = this.account();
    return account ? this.names.transform(account) : '';
  });
  protected readonly isOwn = computed(() => this.rights.isOwn(this.accountId()));

  protected readonly periodList = this.api.periodsResource(() =>
    this.rights.canAssign() ? this.accountId() : undefined,
  );
  protected readonly periodsFailure = computed(() => firstFailureOf([this.periodList]));
  private readonly periods = computed(() => valueOf(this.periodList));
  protected readonly openPeriods = computed(() => this.periods()?.filter(isOpenPeriod) ?? null);
  protected readonly pastPeriods = computed(
    () => this.periods()?.filter((one) => !isOpenPeriod(one)) ?? [],
  );
  protected readonly showsPast = signal(false);
  protected readonly spans = computed(() => spansOf(this.periods() ?? [], (one) => one.roleName));

  protected readonly panel = new PanelState<'giveRole' | 'deactivate'>();
  protected readonly question = new PanelState<AccountQuestion>();
  private readonly roleList = inject(RoleApi).rolesResource(
    () => this.panel.current() === 'giveRole',
  );
  protected readonly roleChoices = computed<readonly RoleChoice[] | null>(
    () =>
      valueOf(this.roleList)?.map((role) => ({
        id: role.id,
        name: role.name,
        allRights: role.allRights,
        mayGive: this.rights.mayGiveRole(role),
      })) ?? null,
  );
  protected readonly giveFailure = computed(
    () => this.panel.failure() ?? firstFailureOf([this.roleList]),
  );

  protected readonly canDeactivate = computed(() => {
    const state = this.account()?.state;
    return this.rights.canSwitchAccounts() && (state === 'ACTIVE' || state === 'INVITED');
  });
  protected readonly canReactivate = computed(
    () => this.rights.canSwitchAccounts() && this.account()?.state === 'DEACTIVATED',
  );
  protected readonly canSendAgain = computed(
    () => this.rights.canInvite() && this.account()?.state === 'INVITED',
  );
  protected readonly offlineReason = computed(() =>
    this.online() ? null : this.text('offline.action'),
  );

  /** Les mots de la question ouverte. */
  protected readonly wording = computed(() => {
    const open = this.question.current();
    switch (open?.kind) {
      case 'endRole': {
        const params = { name: this.name(), role: open.period.roleName };
        if (open.both) {
          return this.write('accounts.endRole.action', 'accounts.endRole.bothEffect', params);
        }
        return open.period.state === 'PLANNED'
          ? this.write('accounts.endRole.cancel', 'accounts.endRole.cancelEffect', params)
          : this.write('accounts.endRole.action', 'accounts.endRole.effect', params);
      }
      case 'reactivate':
        return this.write('accounts.reactivate.action', 'accounts.reactivate.effect', {
          name: this.name(),
        });
      case 'sendAgain':
        return this.write('accounts.sendAgain.action', 'accounts.sendAgain.effect', {
          name: this.name(),
        });
      case undefined:
        return null;
    }
  });

  canLeave(): boolean {
    return this.panel.canLeave() && this.question.canLeave();
  }

  /** L'API arrête d'un coup la période en cours et celle qui est prévue : la question le dit. */
  protected askEnd(period: RolePeriod): void {
    const sameRole = this.openPeriods()?.filter((one) => one.roleId === period.roleId) ?? [];
    this.question.open({ kind: 'endRole', period, both: sameRole.length > 1 });
  }

  protected giveRole(values: RolePeriodValues): void {
    const role = this.roleChoices()?.find((one) => one.id === values.roleId)?.name ?? '';
    void this.panel.run(this.api.giveRole(this.accountId(), values), (periods) => {
      this.periodList.set(periods);
      this.confirmation.show('accounts.done.roleGiven', { name: this.name(), role });
    });
  }

  protected deactivate(reason: string): void {
    void this.panel.run(this.api.deactivate(this.accountId(), reason), () => {
      if (this.isOwn()) {
        // La session vient d'être fermée : l'app redémarre, et dira pourquoi.
        this.location.reload();
        return;
      }
      this.accountChanged('accounts.done.deactivated');
    });
  }

  protected accept(): void {
    const open = this.question.current();
    switch (open?.kind) {
      case 'endRole': {
        const { roleId, roleName, state } = open.period;
        const isCancelled = state === 'PLANNED' && !open.both;
        void this.question.run(this.api.endRole(this.accountId(), roleId), (periods) => {
          this.periodList.set(periods);
          this.confirmation.show(
            isCancelled ? 'accounts.done.roleCancelled' : 'accounts.done.roleEnded',
            { name: this.name(), role: roleName },
          );
        });
        break;
      }
      case 'reactivate':
        void this.question.run(this.api.reactivate(this.accountId()), () =>
          this.accountChanged('accounts.done.reactivated'),
        );
        break;
      case 'sendAgain':
        void this.question.run(this.invitationApi.sendAgain(this.accountId()), () =>
          this.confirmation.show('accounts.done.sentAgain', { name: this.name() }),
        );
    }
  }

  protected reload(): void {
    this.accountRead.reload();
  }

  /** Un compte fermé ou rouvert change aussi l'effet de ses rôles. */
  private accountChanged(key: string): void {
    this.confirmation.show(key, { name: this.name() });
    this.accountRead.reload();
    this.periodList.reload();
  }

  private write(action: string, effect: string, params: Readonly<Record<string, string>>) {
    return { action: this.text(action, params), effect: this.text(effect, params) };
  }

  private text(key: string, params: Readonly<Record<string, string>> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
