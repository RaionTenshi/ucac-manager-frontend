import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { PresenceTotals } from '@core/presence/models/presence-record';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { titleIn } from '@shared/pipes/title-in';
import { HEAT_CLASSES, heatLevelOf } from '@shared/ui/atoms/heat-legend/heat-level';
import { HeatLegend } from '@shared/ui/atoms/heat-legend/heat-legend';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { BigFigure } from '@shared/ui/molecules/big-figure/big-figure';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { HeatMatrix } from '@shared/ui/organisms/heat-matrix/heat-matrix';
import { MatrixCell, MatrixRow } from '@shared/ui/organisms/heat-matrix/heat-matrix-row';
import { RankedBars } from '@shared/ui/organisms/ranked-bars/ranked-bars';
import { RankedRow } from '@shared/ui/organisms/ranked-bars/ranked-row';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { PeriodChoice } from '../../components/molecules/period-choice/period-choice';
import { classReportOf, isOnlyJustified, lowestFirst } from '../../services/class-report';
import { RateText } from '../../services/rate-text';
import { ReportApi } from '../../services/report-api';
import { ReportPeriod } from '../../services/report-period';

/** Sur un téléphone, une carte montre les dernières semaines : le tableau a tout le reste. */
const LAST_WEEKS = 4;
type Layout = 'table' | 'cards';

/** P4 : qui décroche dans cette classe, et dans quel module ? (PRS-13) */
@Component({
  selector: 'app-class-presence',
  imports: [
    BigFigure,
    Breadcrumb,
    ChoiceSwitch,
    ContentPage,
    EmptyState,
    ErrorState,
    HeatLegend,
    HeatMatrix,
    PeriodChoice,
    RankedBars,
    RouterLink,
    Skeleton,
    TextLink,
    TranslocoPipe,
  ],
  providers: [LocalDatePipe],
  templateUrl: './class-presence.html',
})
export class ClassPresence {
  private readonly api = inject(ReportApi);
  private readonly dates = inject(LocalDatePipe);
  private readonly transloco = inject(TranslocoService);
  private readonly texts = inject(RateText);

  readonly placementId = input.required({ transform: numberAttribute });

  protected readonly period = new ReportPeriod();
  private readonly request = computed(() => {
    const yearId = this.period.year()?.id;
    return yearId === undefined
      ? undefined
      : { yearId, placementId: this.placementId(), period: this.period.asked() };
  });
  private readonly weekList = this.api.weeksResource(this.request);
  private readonly studentList = this.api.summary('STUDENT', this.request);
  private readonly moduleList = this.api.summary('MODULE', this.request);
  private readonly classList = this.api.summary('CLASS', this.request);
  private readonly resources = [
    this.period.resource,
    this.weekList,
    ...this.studentList.resources,
    ...this.moduleList.resources,
    ...this.classList.resources,
  ];
  protected readonly failure = computed(() => firstFailureOf(this.resources));
  private readonly line = computed(
    () => this.classList.items()?.find((one) => one.id === this.placementId()) ?? null,
  );
  protected readonly name = computed(() => this.line()?.name ?? null);
  protected readonly totals = computed(() => {
    const totals = this.line()?.totals;
    return totals ? { rate: this.texts.rate(totals, 1), detail: this.texts.detail(totals) } : null;
  });

  protected readonly report = computed(() => {
    const [weeks, students] = [valueOf(this.weekList), this.studentList.items()];
    return weeks && students ? classReportOf(weeks, students) : null;
  });
  protected readonly columns = computed(() =>
    (this.report()?.mondays ?? []).map((monday) => ({
      id: monday,
      label: this.dates.transform(monday, 'dayMonth'),
    })),
  );
  protected readonly rows = computed<readonly MatrixRow[]>(() =>
    (this.report()?.students ?? []).map((one) => ({
      id: one.personId,
      label: one.name ?? this.texts.text('common.nameMissing'),
      total: this.texts.rate(one.totals),
      link: `/presence/students/${one.personId}`,
      cells: one.weeks.map((week) => week && this.cellOf(week)),
    })),
  );
  /** Les mêmes lignes en cartes, avec les dernières semaines. */
  protected readonly cards = computed(() =>
    this.rows().map((row) => ({
      ...row,
      weeks: this.columns()
        .map((column, place) => ({ ...column, cell: row.cells[place] ?? null }))
        .slice(-LAST_WEEKS),
    })),
  );
  protected readonly modules = computed<readonly RankedRow[] | null>(() => {
    const lines = this.moduleList.items();
    return (
      lines &&
      lowestFirst(lines).map((one) => ({
        id: one.id,
        label: titleIn({ title: one.name ?? '', titleEn: one.nameEn }, this.transloco.activeLang()),
        detail: this.texts.detail(one.totals),
        percent: one.totals.rate,
        valueText: this.texts.rate(one.totals),
        link: null,
      }))
    );
  });

  /** `null` : rien de choisi. Les cartes sur un téléphone, le tableau sur un grand écran. */
  protected readonly chosenLayout = signal<Layout | null>(null);
  private readonly isWide = matchMedia('(min-width: 48rem)').matches;
  protected readonly layout = computed<Layout>(
    () => this.chosenLayout() ?? (this.isWide ? 'table' : 'cards'),
  );
  protected readonly layouts = computed(() => [
    { value: 'table' as const, label: this.texts.text('presence.classes.table') },
    { value: 'cards' as const, label: this.texts.text('presence.classes.cards') },
  ]);
  protected readonly colors = HEAT_CLASSES;
  protected readonly yearQuery = computed(() => ({ year: this.period.year()?.id ?? null }));

  protected reload(): void {
    reloadAll(this.resources);
  }

  private cellOf(totals: PresenceTotals): MatrixCell {
    if (isOnlyJustified(totals)) {
      const key = 'presence.classes.onlyJustified';
      return {
        level: 0,
        text: this.texts.text('presence.classes.justifiedLetter'),
        description: this.texts.text(key),
      };
    }
    return {
      level: heatLevelOf(totals.rate ?? 0, 100),
      text: this.texts.rate(totals),
      description: this.texts.rate(totals),
    };
  }
}
