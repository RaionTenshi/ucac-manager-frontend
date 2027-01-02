import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { firstFailureOf, reloadAll } from '@core/http/services/resource-reading';
import { wholeNumber } from '@core/routing/address-number';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { plain } from '@shared/ui/organisms/search-select/search-options';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { HoursCard } from '../../components/molecules/hours-card/hours-card';
import { PeriodChoice } from '../../components/molecules/period-choice/period-choice';
import { hoursByPerson } from '../../services/hours-by-person';
import { usualMonthOf } from '../../services/period-address';
import { ReportApi } from '../../services/report-api';
import { ReportPeriod } from '../../services/report-period';

/** P5 : les heures prévues du personnel sont-elles faites ? (PRS-10, PRS-13) */
@Component({
  selector: 'app-staff-hours',
  imports: [
    Button,
    ContentPage,
    EmptyState,
    ErrorState,
    FullNamePipe,
    HoursCard,
    PeriodChoice,
    RouterLink,
    SearchBox,
    Skeleton,
    TextLink,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './staff-hours.html',
})
export class StaffHours {
  private readonly clock = inject(SchoolClock);
  private readonly names = inject(FullNamePipe);
  private readonly params = toSignal(inject(ActivatedRoute).queryParams, {
    initialValue: {} as Params,
  });
  protected readonly period = new ReportPeriod();

  protected readonly shown = computed(() => {
    const days = this.period.days();
    return this.period.asked() ?? (days && usualMonthOf(days, schoolClockOf(this.clock.now()).day));
  });
  private readonly list = inject(ReportApi).staffHours(() => this.shown() ?? undefined);
  private readonly resources = [this.period.resource, ...this.list.resources];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  /** Une seule personne, quand on vient de sa fiche. */
  protected readonly onlyPerson = computed(() => wholeNumber(textOf(this.params()['person']), 1));
  protected readonly search = signal('');
  protected readonly people = computed(() => {
    const lines = this.list.items();
    return lines && hoursByPerson(lines);
  });
  protected readonly found = computed(() => {
    const [only, searched] = [this.onlyPerson(), plain(this.search())];
    return (this.people() ?? [])
      .filter((one) =>
        only === null ? plain(this.names.transform(one)).includes(searched) : one.personId === only,
      )
      .sort((a, b) => this.names.transform(a).localeCompare(this.names.transform(b)));
  });

  private readonly opened = signal<ReadonlySet<number>>(new Set());

  protected isOpen(personId: number): boolean {
    return this.opened().has(personId) || this.onlyPerson() === personId;
  }

  protected toggle(personId: number): void {
    this.opened.update((all) => {
      const next = new Set(all);
      if (!next.delete(personId)) {
        next.add(personId);
      }
      return next;
    });
  }

  protected reload(): void {
    reloadAll(this.resources);
  }
}

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
