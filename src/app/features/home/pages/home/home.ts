import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { currentYearOf, progressOf } from '@core/academic-years/services/year-reading';
import { Permission, PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { ProgressBar } from '@shared/ui/atoms/progress-bar/progress-bar';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { ShortcutCard } from '@shared/ui/molecules/shortcut-card/shortcut-card';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { HomeApi } from '../../services/home-api';

@Component({
  selector: 'app-home',
  imports: [
    ContentPage,
    EmptyState,
    ErrorState,
    LocalDatePipe,
    ProgressBar,
    ShortcutCard,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './home.html',
})
export class Home {
  private readonly account = inject(CurrentAccount);
  private readonly years = inject(HomeApi).yearsResource();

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
  protected readonly failure = computed(() => firstFailureOf([this.years]));
  protected readonly loaded = computed(() => valueOf(this.years) !== null);
  /** L'année ouverte et son avancement. `null` s'il n'y en a pas. */
  protected readonly openYear = computed(() => {
    const year = currentYearOf(valueOf(this.years) ?? []);
    return year?.state === 'OPEN' ? { ...year, progress: progressOf(year, new Date()) } : null;
  });

  protected reload(): void {
    this.years.reload();
  }
}
