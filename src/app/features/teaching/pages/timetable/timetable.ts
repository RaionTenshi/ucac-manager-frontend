import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { addDays } from '@core/calendar/services/calendar-day';
import { weekOf } from '@core/calendar/services/calendar-week';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { isOnSchoolTime, schoolClockOf } from '@core/calendar/services/school-time';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { StudentPath } from '@core/progressions/services/student-path';
import { toRouteId } from '@core/routing/route-id';
import { minuteOf, SessionBlocks } from '@core/sessions/services/session-blocks';
import { nextSessionOf } from '@core/sessions/services/session-timing';
import { withStatuses } from '@core/presence/services/block-statuses';
import { StudentReport } from '@core/presence/services/student-report';
import { knownName } from '@core/people/services/known-text';
import { Swipe } from '@shared/directives/swipe';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { DayStrip } from '@shared/ui/molecules/day-strip/day-strip';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { TimeBlockCard } from '@shared/ui/molecules/time-block/time-block-card';
import { DayRibbon } from '@shared/ui/organisms/day-ribbon/day-ribbon';
import { DetailSheet } from '@shared/ui/organisms/detail-sheet/detail-sheet';
import { LaneView } from '@shared/ui/organisms/lane-view/lane-view';
import { WeekCanvas } from '@shared/ui/organisms/week-canvas/week-canvas';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { SessionFacts } from '../../components/organisms/session-facts/session-facts';
import { classLanes } from '../../services/class-lanes';
import { ownerText, readTimetableAddress, TimetableLayout } from '../../services/timetable-address';
import { TimetableApi } from '../../services/timetable-api';
import { TimetableOwners } from '../../services/timetable-owners';

const WEEK_DAYS = 7;
/** Le serveur donne 92 jours au plus, le premier et le dernier compris. */
const LONGEST_SEARCH = 91;

/** P1 : un emploi du temps, semaine par semaine (PRG-15). */
@Component({
  selector: 'app-timetable',
  imports: [
    Button,
    ChoiceSwitch,
    ContentPage,
    DayRibbon,
    DayStrip,
    DetailSheet,
    EmptyState,
    ErrorState,
    FormField,
    Icon,
    LaneView,
    LocalDatePipe,
    RouterLink,
    SelectInput,
    SessionFacts,
    Skeleton,
    Swipe,
    TextInput,
    TextLink,
    TimeBlockCard,
    TranslocoPipe,
    WeekCanvas,
  ],
  providers: [FullNamePipe, LocalDatePipe],
  templateUrl: './timetable.html',
})
export class Timetable {
  private readonly api = inject(TimetableApi);
  private readonly blockMaker = inject(SessionBlocks);
  private readonly clock = inject(SchoolClock);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);
  private readonly dates = inject(LocalDatePipe);
  private readonly names = inject(FullNamePipe);

  /** Lu dans l'adresse `/timetable/students/42` : un enfant, ou un étudiant ouvert depuis sa fiche. */
  readonly personId = input(undefined, { transform: toRouteId });

  private readonly params = toSignal(this.route.queryParamMap);
  private readonly address = computed(() => readTimetableAddress(this.params()));
  private readonly nowAtSchool = computed(() => schoolClockOf(this.clock.now()));
  protected readonly today = computed(() => this.nowAtSchool().day);
  protected readonly nowMinute = computed(() => minuteOf(this.nowAtSchool().time));
  protected readonly nowTime = computed(() => this.nowAtSchool().time);
  protected readonly day = computed(() => this.address().day ?? this.today());
  protected readonly week = computed(() => weekOf(this.day()));
  protected readonly lastDay = computed(() => this.week()[WEEK_DAYS - 1] ?? this.day());
  protected readonly onSchoolTime = isOnSchoolTime(new Date());

  protected readonly owners = new TimetableOwners({
    owner: () => this.address().owner,
    studentId: this.personId,
    day: this.day,
  });
  protected readonly ownerValue = computed(() => {
    const shown = this.owners.shown();
    return shown ? ownerText(shown) : '';
  });
  /** Son nom est dans son parcours. S'il ne peut pas être lu, la page s'ouvre sans lui. */
  private readonly path = inject(StudentPath).pathResource(() => {
    const shown = this.owners.shown();
    return shown?.kind === 'student' ? shown.id : undefined;
  });
  protected readonly studentName = computed(() => {
    const shown = this.owners.shown();
    const known =
      shown?.kind === 'student'
        ? (this.owners.children().find((one) => one.personId === shown.id) ??
          valueOf(this.path)?.[0])
        : undefined;
    return known ? this.names.transform(known) : null;
  });
  protected readonly childOptions = computed(() =>
    this.owners.children().map((one) => ({
      value: String(one.personId),
      label: this.names.transform(one),
    })),
  );
  protected readonly shownChild = computed(() => {
    const shown = this.owners.shown();
    return shown?.kind === 'student' ? String(shown.id) : '';
  });

  private readonly request = computed(() => {
    const owner = this.owners.shown();
    return owner ? { owner, from: this.week()[0] ?? this.day(), to: this.lastDay() } : undefined;
  });
  private readonly list = this.api.timetableResource(this.request);
  protected readonly sessions = computed(() => valueOf(this.list));
  protected readonly failure = computed(() =>
    firstFailureOf([this.list, ...this.owners.resources]),
  );

  private readonly overlapList = this.api.overlapsResource(() =>
    this.owners.canBrowse() && !this.owners.isPerson() ? this.request() : undefined,
  );
  protected readonly overlapFailure = computed(() => firstFailureOf([this.overlapList]));
  protected readonly overlaps = computed(() =>
    (valueOf(this.overlapList) ?? []).map((one, index) => {
      const session = this.sessions()?.find(({ id }) => id === one.sessionId);
      const [start, end] = [schoolClockOf(one.otherStart), schoolClockOf(one.otherEnd)];
      return {
        key: index,
        sessionId: one.sessionId,
        name: session?.activity.name ?? this.text('sessions.one'),
        day: start.day,
        message: this.text('sessions.refusal.overlap', {
          who: knownName(one.who) || this.text('common.nameMissing'),
          activity: one.otherActivity,
          from: start.time,
          to: end.time,
        }),
      };
    }),
  );

  /** Un plus : sans cette lecture, une séance finie reste écrite « Tenue ». */
  private readonly presenceList = inject(StudentReport).records(() => {
    const [personId, yearId] = [this.owners.presenceOf(), this.owners.year()?.id];
    const [from, to] = [this.week()[0] ?? this.day(), this.lastDay()];
    return personId === null || yearId === undefined || from > this.today()
      ? undefined
      : { personId, yearId, from, to };
  });
  protected readonly blocks = computed(() =>
    withStatuses(
      this.blockMaker.of(this.sessions() ?? [], this.clock.now()),
      this.presenceList.items() ?? [],
      (key) => this.text(key),
    ),
  );
  protected readonly dayBlocks = computed(() =>
    this.blocks().filter((one) => one.day === this.day()),
  );
  protected readonly isEmpty = computed(() => this.sessions()?.length === 0);

  /** Une semaine vide dit quand est la prochaine séance. */
  private readonly laterList = this.api.timetableResource(() => {
    const owner = this.owners.shown();
    const from = this.today();
    return owner && this.owners.isPerson() && this.isEmpty()
      ? { owner, from, to: addDays(from, LONGEST_SEARCH) }
      : undefined;
  });
  protected readonly nextSession = computed(() =>
    nextSessionOf(valueOf(this.laterList) ?? [], this.clock.now()),
  );

  protected readonly canvasDays = computed(() =>
    this.week().map((day) => ({
      day,
      label: `${this.dates.transform(day, 'weekday')} ${this.dates.transform(day, 'dayNumber')}`,
      isToday: day === this.today(),
    })),
  );
  protected readonly stripDays = computed(() =>
    this.week().map((day) => {
      const count = this.blocks().filter(
        (one) => one.day === day && one.phase !== 'cancelled' && one.phase !== 'missed',
      ).length;
      return {
        day,
        weekday: this.dates.transform(day, 'weekday'),
        number: this.dates.transform(day, 'dayNumber'),
        description: this.text('timetable.dayCount', {
          day: this.dates.transform(day, 'full'),
          count,
        }),
        count,
        isToday: day === this.today(),
      };
    }),
  );
  /** Pour la vue en liste : seulement les jours qui ont quelque chose. */
  protected readonly filledDays = computed(() =>
    this.week()
      .map((day) => ({
        day,
        blocks: this.blocks()
          .filter((one) => one.day === day)
          .sort((a, b) => a.start - b.start),
      }))
      .filter((one) => one.blocks.length > 0),
  );
  protected readonly lanes = computed(() => {
    const classes = this.owners.laneClasses();
    return classes && classLanes(classes, this.sessions() ?? [], this.dayBlocks());
  });

  /** Les couloirs comparent des classes : pour une personne, il n'y a rien à comparer. */
  protected readonly layout = computed<TimetableLayout>(() => {
    const asked = this.address().layout;
    return asked === 'lanes' && this.lanes() === null ? 'calendar' : asked;
  });
  protected readonly layoutOptions = computed(() => [
    { value: 'calendar' as const, label: this.text('timetable.layout.calendar') },
    { value: 'list' as const, label: this.text('timetable.layout.list') },
    ...(this.lanes()
      ? [{ value: 'lanes' as const, label: this.text('timetable.layout.lanes') }]
      : []),
  ]);

  private readonly openedId = signal<number | null>(null);
  protected readonly opened = computed(() => {
    const session = this.sessions()?.find((one) => one.id === this.openedId());
    const block = this.blocks().find((one) => one.id === this.openedId());
    return session && block ? { session, block } : null;
  });

  private readonly freeTime = (minutes: number) =>
    this.text('timetable.free', { time: this.blockMaker.durationText(minutes) });
  /** Pour un département ou un site, « libre » ne voudrait rien dire : libre pour qui ? */
  protected readonly freeText = computed(() =>
    this.owners.isPerson() || this.owners.shown()?.kind === 'class' ? this.freeTime : null,
  );

  protected open(id: number): void {
    this.openedId.set(id);
  }

  protected closeDetail(): void {
    this.openedId.set(null);
  }

  protected chooseOwner(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.go({ of: event.target.value });
    }
  }

  protected showEveryone(): void {
    this.go({ of: 'all' });
  }

  protected chooseChild(personId: string): void {
    void this.router.navigate(['/timetable/students', personId], {
      queryParamsHandling: 'preserve',
    });
  }

  protected chooseLayout(layout: TimetableLayout): void {
    this.go({ layout: layout === 'calendar' ? null : layout });
  }

  protected moveDays(count: number): void {
    this.goTo(addDays(this.day(), count));
  }

  protected moveWeeks(count: number): void {
    this.moveDays(count * WEEK_DAYS);
  }

  protected chooseDate(event: Event): void {
    // Un champ vidé ne dit aucun jour : on reste où l'on est.
    if (event.target instanceof HTMLInputElement && event.target.value) {
      this.goTo(event.target.value);
    }
  }

  protected goTo(day: string): void {
    const leavesClass =
      this.owners.shown()?.kind === 'class' && !this.owners.isSameYear(this.day(), day);
    this.go({ day: day === this.today() ? null : day, ...(leavesClass ? { of: 'all' } : {}) });
  }

  protected reload(): void {
    reloadAll([this.list, this.overlapList, ...this.owners.resources]);
  }

  private go(queryParams: Record<string, string | null>): void {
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
