import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { firstFailureOf, reloadAll } from '@core/http/services/resource-reading';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { BigFigure } from '@shared/ui/molecules/big-figure/big-figure';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { HoursCard } from '../../components/molecules/hours-card/hours-card';
import { PeriodChoice } from '../../components/molecules/period-choice/period-choice';
import { totalOf } from '../../services/hours-by-person';
import { usualMonthOf } from '../../services/period-address';
import { ReportApi } from '../../services/report-api';
import { ReportPeriod } from '../../services/report-period';

/** P5 : mes heures prévues sont-elles faites ? (PRS-10, PRS-13) */
@Component({
  selector: 'app-own-hours',
  imports: [
    BigFigure,
    ContentPage,
    EmptyState,
    ErrorState,
    HoursCard,
    LocalNumberPipe,
    PeriodChoice,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './own-hours.html',
})
export class OwnHours {
  private readonly clock = inject(SchoolClock);
  protected readonly period = new ReportPeriod();

  protected readonly shown = computed(() => {
    const days = this.period.days();
    return this.period.asked() ?? (days && usualMonthOf(days, schoolClockOf(this.clock.now()).day));
  });
  private readonly list = inject(ReportApi).ownHours(() => this.shown() ?? undefined);
  protected readonly lines = this.list.items;
  protected readonly total = computed(() => totalOf(this.lines() ?? []));
  private readonly resources = [this.period.resource, ...this.list.resources];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  protected reload(): void {
    reloadAll(this.resources);
  }
}
