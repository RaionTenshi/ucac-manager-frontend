import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { firstFailureOf, reloadAll } from '@core/http/services/resource-reading';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { RankedBars } from '@shared/ui/organisms/ranked-bars/ranked-bars';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { PeriodChoice } from '../../components/molecules/period-choice/period-choice';
import { lowestFirst } from '../../services/class-report';
import { RateText } from '../../services/rate-text';
import { ReportApi } from '../../services/report-api';
import { ReportPeriod } from '../../services/report-period';

/** P4 : dans quelle classe la présence est-elle la plus basse ? (PRS-13) */
@Component({
  selector: 'app-presence-overview',
  imports: [
    ContentPage,
    EmptyState,
    ErrorState,
    FormField,
    PeriodChoice,
    RankedBars,
    SelectInput,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './presence-overview.html',
})
export class PresenceOverview {
  private readonly texts = inject(RateText);
  protected readonly period = new ReportPeriod();

  private readonly list = inject(ReportApi).summary('CLASS', () => {
    const yearId = this.period.year()?.id;
    return yearId === undefined ? undefined : { yearId, period: this.period.asked() };
  });
  private readonly resources = [this.period.resource, ...this.list.resources];
  protected readonly failure = computed(() => firstFailureOf(this.resources));
  protected readonly rows = computed(() => {
    const lines = this.list.items();
    return (
      lines &&
      lowestFirst(lines).map((one) => ({
        id: one.id,
        label: one.name ?? '',
        detail: this.texts.detail(one.totals),
        percent: one.totals.rate,
        valueText: this.texts.rate(one.totals),
        link: { path: `/presence/classes/${one.id}`, query: this.period.query() },
      }))
    );
  });

  protected reload(): void {
    reloadAll(this.resources);
  }
}
