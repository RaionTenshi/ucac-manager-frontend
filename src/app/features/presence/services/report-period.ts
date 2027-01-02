import { computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { DayRange } from '@core/calendar/services/calendar-month';
import { valueOf } from '@core/http/services/resource-reading';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { periodFrom, yearFrom } from './period-address';

/**
 * L'année et la période d'un rapport, gardées dans l'adresse : on peut recharger la page ou l'envoyer
 * à quelqu'un. À créer avec la page.
 */
export class ReportPeriod {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly address = toSignal(this.route.queryParams, { initialValue: {} as Params });
  readonly resource = inject(SchoolStructure).yearsResource();
  readonly years = computed(() => valueOf(this.resource) ?? []);
  readonly year = computed(() => yearFrom(this.years(), this.address()));
  readonly noYear = computed(() => valueOf(this.resource) !== null && this.year() === null);
  readonly days = computed<DayRange | null>(() => {
    const year = this.year();
    return year && { from: year.startDate, to: year.endDate };
  });
  /** `null` : rien de demandé. */
  readonly asked = computed(() => periodFrom(this.address()));
  /** À ajouter aux liens, pour garder la même année et la même période sur la page suivante. */
  readonly query = computed<Record<string, string | number | null>>(() => ({
    year: this.year()?.id ?? null,
    from: this.asked()?.from ?? null,
    to: this.asked()?.to ?? null,
  }));

  choosePeriod(period: DayRange | null): void {
    this.go({ from: period?.from ?? null, to: period?.to ?? null });
  }

  chooseYear(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.go({ year: event.target.value, from: null, to: null });
    }
  }

  private go(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
