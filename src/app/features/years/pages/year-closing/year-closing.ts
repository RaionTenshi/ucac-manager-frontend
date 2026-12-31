import { Component, computed, inject, input, linkedSignal, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { calendarDayOf } from '@core/calendar/services/calendar-day';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { LIST_SIZE } from '@core/http/services/list-params';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { ReadinessChecklist } from '@shared/ui/molecules/readiness-checklist/readiness-checklist';
import { ReadinessItem } from '@shared/ui/molecules/readiness-checklist/readiness-item';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { BlockingStudent } from '../../models/transition';
import { ClosingPoint, closingPoints } from '../../services/closing-points';
import { ResultApi } from '../../services/result-api';
import { YearApi } from '../../services/year-api';
import { nextPlanned } from '../../services/year-rules';

/** Y3 : peut-on fermer cette année ? */
@Component({
  selector: 'app-year-closing',
  imports: [
    Breadcrumb,
    Button,
    ButtonLink,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FullNamePipe,
    Icon,
    Pagination,
    ReadinessChecklist,
    RouterLink,
    RuleNotice,
    Skeleton,
    StatusChip,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './year-closing.html',
  providers: [LocalDatePipe],
})
export class YearClosing {
  private readonly api = inject(YearApi);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly dates = inject(LocalDatePipe);
  private readonly canViewResults = computed(() => this.account.has(PERMISSIONS.viewProgressions));

  readonly yearId = input.required({ transform: numberAttribute });

  private readonly account = inject(CurrentAccount);
  private readonly yearList = inject(SchoolStructure).yearsResource();
  protected readonly year = computed(() =>
    valueOf(this.yearList)?.find((one) => one.id === this.yearId()),
  );
  protected readonly yearMissing = computed(() => valueOf(this.yearList) !== null && !this.year());
  protected readonly next = computed(() => nextPlanned(valueOf(this.yearList) ?? []));

  protected readonly page = linkedSignal({ source: this.yearId, computation: () => 0 });
  private readonly checkResource = this.api.closingCheckResource(() =>
    this.year()?.state === 'OPEN' ? { yearId: this.yearId(), page: this.page() } : undefined,
  );
  protected readonly check = computed(() => valueOf(this.checkResource));
  protected readonly pageCount = computed(() =>
    Math.ceil((this.check()?.students.total ?? 0) / LIST_SIZE),
  );
  /** Le contrôle donne le nom d'une promotion, mais un lien a besoin de son numéro. */
  private readonly countList = inject(ResultApi).countsResource(() =>
    this.canViewResults() && this.year()?.state === 'OPEN' ? this.yearId() : undefined,
  );

  private readonly resources = [this.yearList, this.checkResource];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  protected readonly points = computed(() => {
    const year = this.year();
    const check = this.check();
    return year && check
      ? closingPoints(check, year, valueOf(this.yearList) ?? [], calendarDayOf(new Date()))
      : null;
  });
  protected readonly blocked = computed(
    () => this.points()?.some((point) => point.level === 'blocking') ?? true,
  );
  protected readonly items = computed<readonly ReadinessItem[]>(() =>
    (this.points() ?? []).map((point, id) => this.itemOf(point, id)),
  );

  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<AcademicYear>();

  canLeave(): boolean {
    // L'année a pu se fermer malgré une réponse perdue : la question n'est alors plus affichée.
    return this.year()?.state !== 'OPEN' || this.panel.canLeave();
  }

  protected resultsQuery(student: BlockingStudent): Record<string, string | number> | null {
    const count = valueOf(this.countList)?.find(
      (one) => one.promotionName === student.promotionName && one.className === student.className,
    );
    if (!count) {
      return null;
    }
    return student.reason === 'UNDECIDED'
      ? { promotion: count.promotionId, result: 'ENROLLED' }
      : { promotion: count.promotionId, only: 'confirm' };
  }

  protected close(year: AcademicYear): void {
    void this.panel.run(
      this.api.close(year.id),
      () => {
        this.confirmation.show('years.done.closed', { year: year.name });
        this.reload();
      },
      // Jamais renvoyé tout seul : on relit d'abord où en est l'année.
      () => this.reload(),
    );
  }

  protected reload(): void {
    reloadAll([...this.resources, this.countList]);
  }

  private itemOf({ kind, level, count, day }: ClosingPoint, id: number): ReadinessItem {
    const params = { count, day: day ? this.dates.transform(day) : '' };
    return {
      id,
      label: this.text(POINT_KEYS[kind].label, params),
      detail: this.text(POINT_KEYS[kind].detail, params),
      ready: level !== 'blocking',
      warning: level === 'warning',
      link: null,
    };
  }

  private text(key: string, params: Record<string, string | number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}

const POINT_KEYS: Readonly<
  Record<ClosingPoint['kind'], { readonly label: string; readonly detail: string }>
> = {
  allDecided: {
    label: 'years.closing.points.allDecided',
    detail: 'years.closing.points.allDecidedHelp',
  },
  undecided: {
    label: 'years.closing.points.undecided',
    detail: 'years.closing.points.undecidedHelp',
  },
  toConfirm: {
    label: 'years.closing.points.toConfirm',
    detail: 'years.closing.points.toConfirmHelp',
  },
  gap: { label: 'years.closing.points.gap', detail: 'years.closing.points.gapHelp' },
  unpublished: {
    label: 'years.closing.points.unpublished',
    detail: 'years.closing.points.unpublishedHelp',
  },
  sessions: {
    label: 'years.closing.points.sessions',
    detail: 'years.closing.points.sessionsHelp',
  },
  early: { label: 'years.closing.points.early', detail: 'years.closing.points.earlyHelp' },
  noNextYear: {
    label: 'years.closing.points.noNextYear',
    detail: 'years.closing.points.noNextYearHelp',
  },
};
