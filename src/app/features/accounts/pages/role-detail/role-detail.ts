import { Component, computed, inject, input, linkedSignal, numberAttribute } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { currentYearOf } from '@core/academic-years/services/year-reading';
import { calendarDayOf } from '@core/calendar/services/calendar-day';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { LIST_SIZE } from '@core/http/services/list-params';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { SpanTimeline } from '@shared/ui/organisms/span-timeline/span-timeline';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { PeriodCard } from '../../components/molecules/period-card/period-card';
import { RightsList } from '../../components/organisms/rights-list/rights-list';
import { RoleNameForm } from '../../components/organisms/role-name-form/role-name-form';
import { SCOPE_LOOKS } from '../../models/scope-looks';
import { AccessRights } from '../../services/access-rights';
import { isHeldBetween, isOpenPeriod, spansOf } from '../../services/period-reading';
import { isWithoutEffect, widestScopeOf } from '../../services/right-reading';
import { RoleApi } from '../../services/role-api';
import { ScopeTargets } from '../../services/scope-targets';

const HOLDER_VIEWS = ['today', 'year', 'always'] as const;
type HolderView = (typeof HOLDER_VIEWS)[number];

const HOLDER_VIEW_KEYS: Readonly<Record<HolderView, string>> = {
  today: 'accounts.today',
  year: 'accounts.holders.year',
  always: 'accounts.holders.always',
};

/** Plus de lignes que cela ne se liraient plus sur un dessin. */
const MOST_SPANS = 30;

/** C5 : que permet ce rôle, et qui l'a eu ? */
@Component({
  selector: 'app-role-detail',
  imports: [
    Breadcrumb,
    Button,
    ButtonLink,
    ChoiceSwitch,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormField,
    FormPanel,
    FullNamePipe,
    Icon,
    Pagination,
    PeriodCard,
    RightsList,
    RoleNameForm,
    RouterLink,
    RuleNotice,
    SelectInput,
    Skeleton,
    SpanTimeline,
    TextLink,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './role-detail.html',
})
export class RoleDetail {
  private readonly api = inject(RoleApi);
  private readonly structure = inject(SchoolStructure);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly names = inject(FullNamePipe);
  private readonly router = inject(Router);
  private readonly online = inject(NetworkStatus).online;
  protected readonly access = inject(AccessRights);

  readonly roleId = input.required({ transform: numberAttribute });

  protected readonly today = calendarDayOf(new Date());
  private readonly roleRead = this.api.roleResource(this.roleId);
  private readonly rightList = this.api.rightsResource();
  protected readonly role = computed(() => valueOf(this.roleRead));
  protected readonly rights = computed(() => valueOf(this.rightList));
  protected readonly failure = computed(() => firstFailureOf([this.roleRead, this.rightList]));
  protected readonly targets = new ScopeTargets(this.structure, this.access.canViewStructure);
  protected readonly widest = computed(() => {
    const role = this.role();
    const scope = role && widestScopeOf(role);
    return scope && SCOPE_LOOKS[scope];
  });
  protected readonly withoutEffect = computed(() => {
    const role = this.role();
    return !!role && isWithoutEffect(role, this.rights() ?? []);
  });

  /** Tout l'historique arrive d'un coup : on trie et on découpe ici, sans rappeler le serveur. */
  protected readonly holderList = this.api.holdersResource(() =>
    this.access.canAssign() ? this.roleId() : undefined,
  );
  protected readonly holdersFailure = computed(() => firstFailureOf([this.holderList]));
  private readonly periods = computed(() => valueOf(this.holderList));
  /** Aujourd'hui ou plus tard : tant qu'il en reste, le rôle ne se supprime pas. */
  protected readonly openCount = computed(() => this.periods()?.filter(isOpenPeriod).length ?? 0);
  protected readonly currentCount = computed(
    () => this.periods()?.filter((one) => one.state === 'CURRENT').length ?? 0,
  );

  private readonly yearList = this.structure.yearsResource();
  protected readonly years = computed(() => valueOf(this.yearList) ?? []);
  protected readonly yearId = linkedSignal(() => currentYearOf(this.years())?.id);
  protected readonly holderView = linkedSignal<HolderView>(() =>
    // Un rôle supprimé n'est plus tenu par personne : on montre directement son histoire.
    this.role()?.deleted ? 'always' : 'today',
  );
  protected readonly holderViews = computed(() =>
    HOLDER_VIEWS.map((value) => ({ value, label: this.text(HOLDER_VIEW_KEYS[value]) })),
  );
  protected readonly holders = computed(() => {
    const periods = this.periods();
    switch (this.holderView()) {
      case 'today':
        return periods?.filter((one) => one.state === 'CURRENT') ?? null;
      case 'year': {
        const year = this.years().find((one) => one.id === this.yearId());
        return year
          ? (periods?.filter((one) => isHeldBetween(one, year.startDate, year.endDate)) ?? null)
          : [];
      }
      case 'always':
        return periods;
    }
  });
  protected readonly page = linkedSignal(() => {
    this.holders();
    return 0;
  });
  protected readonly pageCount = computed(() =>
    Math.ceil((this.holders()?.length ?? 0) / LIST_SIZE),
  );
  protected readonly shownHolders = computed(
    () => this.holders()?.slice(this.page() * LIST_SIZE, (this.page() + 1) * LIST_SIZE) ?? [],
  );
  protected readonly spans = computed(() => {
    const holders = this.holders() ?? [];
    return holders.length > MOST_SPANS ? [] : spansOf(holders, (one) => this.names.transform(one));
  });

  /** Sans la liste des titulaires, on ne le sait pas : le serveur refusera s'il le faut. */
  protected readonly isOwn = computed(
    () =>
      this.periods()?.some((one) => one.state === 'CURRENT' && this.access.isOwn(one.accountId)) ??
      false,
  );
  private readonly changeable = computed(() => {
    const role = this.role();
    return !!role && !role.allRights && !role.deleted && !this.isOwn();
  });
  protected readonly canUpdate = computed(() => this.changeable() && this.access.canUpdateRoles());
  protected readonly canDelete = computed(() => this.changeable() && this.access.canDeleteRoles());
  protected readonly canCopy = computed(
    () => this.access.canCreateRoles() && !!this.role() && !this.role()?.allRights,
  );

  protected readonly renaming = new PanelState<'rename'>();
  protected readonly deleting = new PanelState<'delete'>();
  protected readonly offlineReason = computed(() =>
    this.online() ? null : this.text('offline.action'),
  );
  protected readonly deleteReason = computed(
    () =>
      this.offlineReason() ??
      (this.openCount() > 0
        ? this.text('accounts.deleteRole.held', { count: this.openCount() })
        : null),
  );

  canLeave(): boolean {
    return this.renaming.canLeave() && this.deleting.canLeave();
  }

  protected rename(name: string): void {
    void this.renaming.run(this.api.rename(this.roleId(), name), (role) => {
      this.roleRead.set(role);
      this.confirmation.show('accounts.done.roleRenamed', { name: role.name });
    });
  }

  protected delete(): void {
    void this.deleting.run(this.api.delete(this.roleId()), (role) => {
      this.confirmation.show('accounts.done.roleDeleted', { name: role.name });
      void this.router.navigate(['/roles']);
    });
  }

  protected chooseYear(id: string): void {
    this.yearId.set(Number(id));
  }

  protected reload(): void {
    reloadAll([this.roleRead, this.rightList]);
  }

  private text(key: string, params: Readonly<Record<string, unknown>> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
