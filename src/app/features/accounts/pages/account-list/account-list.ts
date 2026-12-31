import { HttpResourceRef } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ACCOUNT_STATE_LOOKS } from '@core/accounts/models/account-state-looks';
import { ACCOUNT_STATES, AccountState } from '@core/accounts/models/account';
import { Page } from '@core/http/models/page';
import { LIST_SIZE } from '@core/http/services/list-params';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { localeOf } from '@shared/models/language';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TableCell } from '@shared/ui/atoms/table-parts/table-cell';
import { TableRow } from '@shared/ui/atoms/table-parts/table-row';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { Segment } from '@shared/ui/molecules/segmented-bar/segment';
import { SegmentedBar } from '@shared/ui/molecules/segmented-bar/segmented-bar';
import { DataTable } from '@shared/ui/organisms/data-table/data-table';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { AccountCard } from '../../components/molecules/account-card/account-card';
import { AccessRights } from '../../services/access-rights';
import { AccountApi } from '../../services/account-api';
import {
  accountAddressOf,
  AccountFilters,
  accountFiltersFrom,
} from '../../services/account-filters';
import { InvitationApi } from '../../services/invitation-api';
import { RoleApi } from '../../services/role-api';

/** Un total seulement : une ligne suffit. */
const COUNT_ONLY = { page: 0, size: 1 } as const;

/** C1 : qui peut entrer dans l'app ? */
@Component({
  selector: 'app-account-list',
  imports: [
    AccountCard,
    Button,
    ButtonLink,
    ContentPage,
    DataTable,
    EmptyState,
    ErrorState,
    FormField,
    FullNamePipe,
    Icon,
    InitialsAvatar,
    LocalNumberPipe,
    Pagination,
    RouterLink,
    SearchBox,
    SegmentedBar,
    SelectInput,
    Skeleton,
    StatusChip,
    TableCell,
    TableRow,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './account-list.html',
})
export class AccountList {
  private readonly api = inject(AccountApi);
  private readonly invitationApi = inject(InvitationApi);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly rights = inject(AccessRights);

  private readonly address = toSignal(this.route.queryParams, { initialValue: {} });
  protected readonly filters = computed(() => accountFiltersFrom(this.address()));
  /** En mémoire seulement : une adresse reste dans l'historique du navigateur. */
  protected readonly query = signal('');

  private readonly accounts = this.api.accountsResource(() => {
    const { state, roleId, page } = this.filters();
    return { page, query: this.query(), filters: { state, roleId } };
  });
  private readonly roleList = inject(RoleApi).rolesResource(this.rights.canReadRoles);
  protected readonly roles = computed(() => valueOf(this.roleList) ?? []);

  /**
   * Presque toutes les personnes sans connexion n'ont même pas de compte. Celui qui peut inviter les
   * voit donc toutes dans « Non invité », et cette part mène à la page des invitations.
   */
  private readonly countsPeople = computed(
    () => this.rights.canInvite() && this.filters().roleId === null,
  );
  private readonly counts = ACCOUNT_STATES.map((state) => ({
    state,
    totals:
      state === 'NOT_INVITED'
        ? [
            totalOf(this.countOf(state, () => !this.countsPeople())),
            totalOf(this.invitationApi.inviteesResource('invitable', () => this.countRequest())),
            totalOf(
              this.invitationApi.inviteesResource('not-invitable', () => this.countRequest()),
            ),
          ]
        : [totalOf(this.countOf(state, () => true))],
  }));
  protected readonly segments = computed<readonly Segment<AccountState>[]>(() => {
    const counts = this.counts.map(({ state, totals }) => {
      const read = totals.map((total) => total());
      return read.every((total) => total !== null)
        ? { state, count: read.reduce((sum, total) => sum + total, 0) }
        : null;
    });
    return counts.every((one) => one !== null)
      ? counts.map(({ state, count }) => this.segmentOf(state, count))
      : [];
  });

  /** Un seul administrateur : s'il perd son accès, plus personne ne peut gérer l'app. */
  private readonly administrators = this.api.accountsResource(() => {
    const role = this.roles().find((one) => one.allRights);
    return role && this.rights.administrator()
      ? { ...COUNT_ONLY, filters: { roleId: role.id, state: 'ACTIVE' } }
      : undefined;
  });
  protected readonly isAloneAdministrator = computed(
    () => valueOf(this.administrators)?.total === 1,
  );

  protected readonly failure = computed(() => firstFailureOf([this.accounts]));
  protected readonly list = computed(() => {
    const page = valueOf(this.accounts);
    return page && { ...page, pageCount: Math.ceil(page.total / LIST_SIZE) };
  });
  protected readonly filtered = computed(
    () => this.query() !== '' || !!(this.filters().state ?? this.filters().roleId),
  );
  protected readonly columns = computed(() =>
    ['accounts.fields.name', 'accounts.fields.email', 'accounts.fields.state'].map((key) =>
      this.text(key),
    ),
  );
  protected readonly looks = ACCOUNT_STATE_LOOKS;

  /** Un filtre change la liste : on repart de la première page. */
  protected update(change: Partial<AccountFilters>): Promise<boolean> {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: accountAddressOf({ ...this.filters(), page: 0, ...change }),
    });
  }

  protected async search(query: string): Promise<void> {
    if (this.filters().page > 0) {
      await this.update({ page: 0 });
    }
    this.query.set(query);
  }

  protected chooseState(state: AccountState | null): void {
    if (state === 'NOT_INVITED' && this.countsPeople()) {
      void this.router.navigate(['/accounts/invite']);
    } else {
      void this.update({ state });
    }
  }

  protected chooseRole(id: string): void {
    void this.update({ roleId: id === '' ? null : Number(id) });
  }

  protected clear(): void {
    this.query.set('');
    void this.update({ state: null, roleId: null });
  }

  protected reload(): void {
    this.accounts.reload();
  }

  private countOf(state: AccountState, needed: () => boolean) {
    return this.api.accountsResource(() =>
      needed() ? { ...COUNT_ONLY, filters: { state, roleId: this.filters().roleId } } : undefined,
    );
  }

  private countRequest() {
    return this.countsPeople() ? COUNT_ONLY : undefined;
  }

  private segmentOf(state: AccountState, count: number): Segment<AccountState> {
    const onlyAccounts = state === 'NOT_INVITED' && !this.countsPeople();
    return {
      value: state,
      label: this.text(onlyAccounts ? 'accounts.list.neverLinked' : ACCOUNT_STATE_LOOKS[state].key),
      count,
      countText: count.toLocaleString(localeOf(this.transloco.activeLang())),
      selectable: true,
    };
  }

  private text(key: string): string {
    return this.transloco.translate(key, {}, this.transloco.activeLang());
  }
}

/** Le total d'une liste : 0 si elle n'est pas demandée, `null` tant qu'elle n'est pas lue. */
function totalOf<T>(page: HttpResourceRef<Page<T> | undefined>): () => number | null {
  return () => (page.status() === 'idle' ? 0 : (valueOf(page)?.total ?? null));
}
