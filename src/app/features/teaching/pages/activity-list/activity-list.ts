import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { currentYearOf } from '@core/academic-years/services/year-reading';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { pageTo } from '@core/routing/address-number';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { TableCell } from '@shared/ui/atoms/table-parts/table-cell';
import { TableRow } from '@shared/ui/atoms/table-parts/table-row';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { DataTable } from '@shared/ui/organisms/data-table/data-table';
import { HoursBar } from '../../components/molecules/hours-bar/hours-bar';
import { Activity } from '../../models/activity';
import { ActivityCard } from '../../components/molecules/activity-card/activity-card';
import { activityLines } from '../../services/activity-lines';
import { ActivityApi } from '../../services/activity-api';
import { readActivityListAddress } from '../../services/activity-list-address';
import { ActivityTypeApi } from '../../services/activity-type-api';
import { YearClasses } from '../../services/year-classes';

const PAGE_LINES = 20;

/** P2 : les activités d'une année. */
@Component({
  selector: 'app-activity-list',
  imports: [
    ActivityCard,
    Button,
    ButtonLink,
    ContentPage,
    DataTable,
    EmptyState,
    ErrorState,
    FormField,
    HoursBar,
    Icon,
    Pagination,
    RouterLink,
    RuleNotice,
    SearchBox,
    SelectInput,
    Skeleton,
    TableCell,
    TableRow,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './activity-list.html',
})
export class ActivityList {
  private readonly account = inject(CurrentAccount);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly params = toSignal(this.route.queryParamMap);
  protected readonly address = computed(() => readActivityListAddress(this.params()));

  private readonly yearList = inject(SchoolStructure).yearsResource();
  protected readonly years = computed(() => valueOf(this.yearList) ?? []);
  protected readonly year = computed(() => {
    const years = this.years();
    return years.find((one) => one.id === this.address().yearId) ?? currentYearOf(years);
  });
  protected readonly typeList = inject(ActivityTypeApi).typesResource();
  protected readonly types = computed(() => valueOf(this.typeList) ?? []);
  /** Filtrer par classe demande le droit de voir la structure. Sans lui, le filtre ne s'affiche pas. */
  private readonly yearClasses = new YearClasses(
    () => this.account.has(PERMISSIONS.viewStructure),
    () => this.year()?.id,
  );
  protected readonly classes = computed(() => {
    const year = this.year();
    return (year && this.yearClasses.of(year)) ?? [];
  });

  private readonly api = inject(ActivityApi);
  private readonly list = this.api.activities(() => {
    const yearId = this.year()?.id;
    return yearId === undefined ? undefined : { ...this.address(), yearId };
  });
  protected readonly canViewHours = computed(() => this.account.has(PERMISSIONS.viewHours));
  private readonly hourList = this.api.yearHours(() =>
    this.canViewHours() ? this.year()?.id : undefined,
  );
  /** Sans les heures, la liste reste utile : leur échec ne la cache pas. */
  protected readonly hoursFailure = computed(() => firstFailureOf(this.hourList.resources));
  private readonly resources = [
    this.yearList,
    this.typeList,
    ...this.list.resources,
    ...this.yearClasses.resources,
  ];
  protected readonly failure = computed(() => firstFailureOf(this.resources));
  /** On attend les heures avant de montrer la liste, pour que l'ordre ne change pas sous les yeux. */
  protected readonly lines = computed(() => {
    const activities = this.list.items();
    const hours = this.hourList.items();
    const waiting = this.canViewHours() && hours === null && this.hoursFailure() === null;
    return activities === null || waiting ? null : activityLines(activities, new Map(hours ?? []));
  });
  protected readonly pageLines = computed(() => {
    const first = this.address().page * PAGE_LINES;
    return this.lines()?.slice(first, first + PAGE_LINES) ?? [];
  });
  /** L'app lit 500 activités au plus. Au-delà, elle le dit. */
  protected readonly total = computed(() => valueOf(this.list.resources[0] ?? null)?.total ?? 0);
  /** Une école toute neuve n'a pas encore d'année : il n'y a alors rien à attendre. */
  protected readonly noYear = computed(() => valueOf(this.yearList)?.length === 0);
  protected readonly pageCount = computed(() =>
    Math.ceil((this.lines()?.length ?? 0) / PAGE_LINES),
  );
  protected readonly filtered = computed(() => {
    const { query, placementId, typeId } = this.address();
    return query !== '' || placementId !== null || typeId !== null;
  });
  protected readonly canCreate = computed(() => this.account.has(PERMISSIONS.planTeaching));

  protected columnNames(): readonly string[] {
    const keys = ['teaching.activities.one', 'teaching.fields.classes', 'teaching.hours.students'];
    const language = this.transloco.activeLang();
    return keys.map((key) => this.transloco.translate(key, {}, language));
  }

  protected classNames(activity: Activity): string {
    return activity.classes.map((one) => one.className).join(', ');
  }

  protected find(query: string): void {
    this.go({ query: query || null, page: null });
  }

  /** Une classe n'existe que dans son année : changer d'année l'oublie. */
  protected chooseYear(event: Event): void {
    this.go({ year: chosenIn(event), class: null, page: null });
  }

  protected chooseClass(event: Event): void {
    this.go({ class: chosenIn(event), page: null });
  }

  protected chooseType(event: Event): void {
    this.go({ type: chosenIn(event), page: null });
  }

  protected movePage(page: number): void {
    this.go({ page: pageTo(page) });
  }

  protected clear(): void {
    this.go({ query: null, class: null, type: null, page: null });
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  protected reloadHours(): void {
    reloadAll(this.hourList.resources);
  }

  private go(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}

function chosenIn(event: Event): string | null {
  return event.target instanceof HTMLSelectElement ? event.target.value || null : null;
}
