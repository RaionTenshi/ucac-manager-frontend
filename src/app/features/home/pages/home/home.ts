import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { currentYearOf, progressOf } from '@core/academic-years/services/year-reading';
import { Permission, PERMISSIONS, YEAR_PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ShortcutCard } from '@shared/ui/molecules/shortcut-card/shortcut-card';
import { PeriodPanel } from '@shared/ui/organisms/period-panel/period-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { HomeApi } from '../../services/home-api';

@Component({
  selector: 'app-home',
  imports: [
    Button,
    ContentPage,
    EmptyState,
    ErrorState,
    FullNamePipe,
    LocalDatePipe,
    PeriodPanel,
    RuleNotice,
    ShortcutCard,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './home.html',
})
export class Home {
  private readonly account = inject(CurrentAccount);
  private readonly api = inject(HomeApi);
  private readonly years = this.api.yearsResource();

  protected readonly firstName = computed(() => this.account.user()?.firstName ?? '');
  protected readonly canViewStructure = computed(() => this.account.has(PERMISSIONS.viewStructure));
  protected readonly canViewPeople = computed(
    () => this.account.has(PERMISSIONS.viewStudents) || this.account.has(PERMISSIONS.viewStaff),
  );
  /** Le raccourci mène aux comptes, ou aux rôles pour celui qui ne peut voir qu'eux. */
  protected readonly accountsLink = computed(() => {
    const { inviteUsers, viewAccounts, assignRoles, createRoles, updateRoles } = PERMISSIONS;
    const hasOne = (permissions: readonly Permission[]) =>
      permissions.some((one) => this.account.has(one));
    if (hasOne([inviteUsers, viewAccounts, assignRoles])) {
      return '/accounts';
    }
    return hasOne([createRoles, updateRoles]) ? '/roles' : null;
  });
  protected readonly canViewYears = computed(() =>
    YEAR_PERMISSIONS.some((one) => this.account.has(one)),
  );
  protected readonly ownPathLink = computed(() => {
    const user = this.account.user();
    return user?.situations.includes('STUDENT') ? `/years/students/${user.personId}` : null;
  });
  private readonly childList = this.api.childrenResource(
    () => this.account.user()?.situations.includes('PARENT') ?? false,
  );
  protected readonly children = computed(() => valueOf(this.childList) ?? []);
  protected readonly childrenFailure = computed(() => firstFailureOf([this.childList]));
  protected readonly hasShortcuts = computed(
    () =>
      this.canViewPeople() ||
      this.canViewYears() ||
      this.canViewStructure() ||
      this.accountsLink() !== null ||
      this.ownPathLink() !== null ||
      this.children().length > 0,
  );
  protected readonly failure = computed(() => firstFailureOf([this.years]));
  protected readonly loaded = computed(() => valueOf(this.years) !== null);
  /** L'année ouverte et son avancement. `null` s'il n'y en a pas. */
  protected readonly openYear = computed(() => {
    const year = currentYearOf(valueOf(this.years) ?? []);
    return year?.state === 'OPEN' ? { ...year, progress: progressOf(year, new Date()) } : null;
  });

  protected reloadChildren(): void {
    this.childList.reload();
  }

  protected reload(): void {
    this.years.reload();
  }
}
