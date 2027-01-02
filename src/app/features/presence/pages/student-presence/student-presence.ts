import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { calendarMonthFrom, monthOf } from '@core/calendar/services/calendar-month';
import { calendarDayFrom, weekOf } from '@core/calendar/services/calendar-week';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { PresenceRecord } from '@core/presence/models/presence-record';
import { PRESENCE_STATUS_LOOKS } from '@core/presence/models/presence-status';
import { StudentReport } from '@core/presence/services/student-report';
import { StudentPath } from '@core/progressions/services/student-path';
import { toRouteId } from '@core/routing/route-id';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { HeatLegend } from '@shared/ui/atoms/heat-legend/heat-legend';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { BigFigure } from '@shared/ui/molecules/big-figure/big-figure';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { HeatCalendar } from '@shared/ui/organisms/heat-calendar/heat-calendar';
import { HeatDay, HeatMonth } from '@shared/ui/organisms/heat-calendar/heat-month';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { RecordCard } from '../../components/organisms/record-card/record-card';
import { yearFrom } from '../../services/period-address';
import { firstMonthOf, PresenceDay, presenceMonths } from '../../services/presence-days';
import { SigningApi } from '../../services/signing-api';

type Layout = 'calendar' | 'list';

/** P3 : combien d'heures sont comptées à cet étudiant ? (PRS-13, ACC-15) */
@Component({
  selector: 'app-student-presence',
  imports: [
    BigFigure,
    Breadcrumb,
    ChoiceSwitch,
    ContentPage,
    EmptyState,
    ErrorState,
    FormField,
    HeatCalendar,
    HeatLegend,
    Icon,
    LocalDatePipe,
    LocalNumberPipe,
    RecordCard,
    SelectInput,
    Skeleton,
    TranslocoPipe,
  ],
  providers: [FullNamePipe, LocalDatePipe, LocalNumberPipe],
  templateUrl: './student-presence.html',
})
export class StudentPresence {
  private readonly signingApi = inject(SigningApi);
  private readonly report = inject(StudentReport);
  private readonly account = inject(CurrentAccount);
  private readonly clock = inject(SchoolClock);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);
  private readonly names = inject(FullNamePipe);
  private readonly dates = inject(LocalDatePipe);
  private readonly numbers = inject(LocalNumberPipe);

  /** Absent de l'adresse `/presence/me` : soi-même, ou son premier enfant. */
  readonly personId = input(undefined, { transform: toRouteId });

  private readonly address = toSignal(this.route.queryParams, { initialValue: {} as Params });
  private readonly situations = computed(() => this.account.user()?.situations ?? []);
  private readonly childList = this.signingApi.childrenResource(() =>
    this.situations().includes('PARENT'),
  );
  private readonly children = computed(() => valueOf(this.childList) ?? []);
  protected readonly studentId = computed(
    () =>
      this.personId() ??
      (this.situations().includes('STUDENT')
        ? this.account.user()?.personId
        : this.children()[0]?.personId),
  );
  protected readonly isSelf = computed(() => this.account.user()?.personId === this.studentId());
  protected readonly childOptions = computed(() =>
    this.children().map((one) => ({
      value: String(one.personId),
      label: this.names.transform(one),
    })),
  );
  protected readonly shownChild = computed(() => String(this.studentId() ?? ''));
  /** Un parent sans enfant inscrit, ou une adresse ouverte par quelqu'un qui n'étudie pas. */
  protected readonly nobody = computed(
    () =>
      this.studentId() === undefined &&
      (!this.situations().includes('PARENT') || valueOf(this.childList) !== null),
  );

  /** Son nom et ses années sont dans son parcours. Sans lui, la page s'ouvre quand même. */
  private readonly path = inject(StudentPath).pathResource(this.studentId);
  protected readonly name = computed(() => {
    const known =
      this.children().find((one) => one.personId === this.studentId()) ?? valueOf(this.path)?.[0];
    return known ? this.names.transform(known) : null;
  });
  private readonly yearList = inject(SchoolStructure).yearsResource();
  protected readonly years = computed(() => {
    const years = valueOf(this.yearList) ?? [];
    const own = valueOf(this.path)?.map((one) => one.yearId) ?? [];
    return own.length > 0 ? years.filter((one) => own.includes(one.id)) : years;
  });
  /** On attend le parcours : sans lui, on choisirait peut-être une année où il n'était pas là. */
  protected readonly year = computed(() =>
    this.path.isLoading() ? null : yearFrom(this.years(), this.address()),
  );

  private readonly request = computed(() => {
    const [personId, yearId] = [this.studentId(), this.year()?.id];
    return personId === undefined || yearId === undefined ? undefined : { personId, yearId };
  });
  private readonly totalCount = this.report.totalsResource(this.request);
  private readonly recordList = this.report.records(this.request);
  protected readonly totals = computed(() => valueOf(this.totalCount));
  protected readonly records = this.recordList.items;
  private readonly resources = [
    this.childList,
    this.yearList,
    this.totalCount,
    ...this.recordList.resources,
  ];
  protected readonly failure = computed(() => firstFailureOf(this.resources));
  protected readonly noYear = computed(
    () => valueOf(this.yearList) !== null && !this.path.isLoading() && this.year() === null,
  );

  protected readonly parents = computed(() =>
    !this.isSelf() && this.account.has(PERMISSIONS.viewPresence)
      ? [{ label: this.text('presence.classes.title'), link: '/presence' }]
      : [],
  );
  protected readonly counts = computed(() => {
    const totals = this.totals();
    return totals
      ? ([
          { look: PRESENCE_STATUS_LOOKS.PRESENT, count: totals.present },
          { look: PRESENCE_STATUS_LOOKS.LATE, count: totals.late },
          { look: PRESENCE_STATUS_LOOKS.ABSENT, count: totals.absent },
        ] as const)
      : [];
  });

  // Le calendrier.
  private readonly yearMonths = computed(() => {
    const [year, records] = [this.year(), this.records()];
    return year && records
      ? presenceMonths(records, { from: year.startDate, to: year.endDate })
      : [];
  });
  protected readonly months = computed<readonly HeatMonth[]>(() =>
    this.yearMonths().map(({ month, weeks }) => ({
      id: month,
      label: this.dates.transform(`${month}-01`, 'month'),
      weeks: weeks.map((week) => week.map((day) => day && this.heatDayOf(day))),
    })),
  );
  protected readonly weekdays = computed(() =>
    weekOf(this.today()).map((day) => this.dates.transform(day, 'weekday')),
  );
  private readonly today = computed(() => schoolClockOf(this.clock.now()).day);
  private readonly askedDay = computed(() => calendarDayFrom(textOf(this.address()['day'])));
  protected readonly month = computed(() => {
    const months = this.yearMonths().map((one) => one.month);
    const day = this.askedDay();
    const asked = calendarMonthFrom(textOf(this.address()['month'])) ?? (day && monthOf(day));
    return asked && months.includes(asked)
      ? asked
      : (firstMonthOf(months, this.records() ?? [], this.today()) ?? '');
  });
  /** Un jour d'un autre mois ne se montre pas : le mois a changé depuis. */
  protected readonly day = computed(() => {
    const day = this.askedDay();
    return day && monthOf(day) === this.month() ? day : null;
  });
  protected readonly layout = computed<Layout>(() =>
    this.address()['layout'] === 'list' ? 'list' : 'calendar',
  );
  protected readonly layouts = computed(() => [
    { value: 'calendar' as const, label: this.text('timetable.layout.calendar') },
    { value: 'list' as const, label: this.text('timetable.layout.list') },
  ]);
  /** Dans le calendrier, les séances du jour choisi. Dans la liste, toutes, la dernière d'abord. */
  protected readonly shownRecords = computed<readonly PresenceRecord[]>(() => {
    const records = [...(this.records() ?? [])];
    return this.layout() === 'list'
      ? records.sort((a, b) => keyOf(b).localeCompare(keyOf(a)))
      : records
          .filter((one) => one.day === this.day())
          .sort((a, b) => keyOf(a).localeCompare(keyOf(b)));
  });

  // Les signatures d'une séance.
  protected readonly openedSession = signal<number | null>(null);
  private readonly signatureList = this.signingApi.ownSignaturesResource(() => {
    const [personId, sessionId] = [this.studentId(), this.openedSession()];
    return personId === undefined || sessionId === null ? undefined : { personId, sessionId };
  });
  protected readonly signatures = computed(() =>
    this.signatureList.isLoading() ? null : valueOf(this.signatureList),
  );
  protected readonly signatureProblem = computed(() => {
    const failure = firstFailureOf([this.signatureList]);
    return failure && (failure.message ?? this.text(failure.fallbackKey));
  });

  protected toggle(sessionId: number): void {
    this.openedSession.update((opened) => (opened === sessionId ? null : sessionId));
  }

  protected chooseChild(personId: string): void {
    void this.router.navigate(['/presence/students', personId]);
  }

  protected chooseYear(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.go({ year: event.target.value, month: null, day: null });
    }
  }

  protected chooseMonth(month: string): void {
    this.go({ month, day: null });
  }

  protected chooseDay(day: string): void {
    this.go({ month: monthOf(day), day });
  }

  protected chooseLayout(layout: Layout): void {
    this.go({ layout: layout === 'list' ? 'list' : null });
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  private heatDayOf(day: PresenceDay): HeatDay {
    const title = this.dates.transform(day.day, 'full');
    return {
      day: day.day,
      number: this.dates.transform(day.day, 'dayNumber'),
      level: day.level,
      filled: day.records.length > 0,
      mark: day.absences > 0 ? PRESENCE_STATUS_LOOKS.ABSENT.icon : null,
      description: this.text(
        day.absences > 0 ? 'presence.report.dayAbsent' : 'presence.report.dayHours',
        {
          day: title,
          counted: this.numbers.transform(day.countedHours),
          total: this.numbers.transform(day.sessionHours),
          count: day.absences,
        },
      ),
    };
  }

  private go(queryParams: Params): void {
    this.openedSession.set(null);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }

  private text(key: string, params: Record<string, string | number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}

/** Le jour puis l'heure : comparer ces textes compare les moments. */
function keyOf({ day, startTime }: PresenceRecord): string {
  return `${day} ${startTime}`;
}

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
