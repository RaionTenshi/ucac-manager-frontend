import { Component, computed, inject, input, linkedSignal, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { calendarDayOf } from '@core/calendar/services/calendar-day';
import { promotionChoices } from '@core/enrolment/services/enrolment-choices';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { Progression } from '@core/progressions/models/progression';
import { YEAR_RESULT_LOOKS } from '@core/progressions/models/year-result-looks';
import {
  newestFirst,
  studentTargetOf,
  withoutReasons,
} from '@core/progressions/services/path-reading';
import { StudentPath } from '@core/progressions/services/student-path';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { LevelPath } from '@shared/ui/organisms/level-path/level-path';
import { StepMark, PathStep } from '@shared/ui/organisms/level-path/path-step';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { PathYearCard } from '../../components/molecules/path-year-card/path-year-card';
import { AbsenceForm } from '../../components/organisms/absence-form/absence-form';
import { ReenrolmentForm } from '../../components/organisms/reenrolment-form/reenrolment-form';
import { TrainingPathForm } from '../../components/organisms/training-path-form/training-path-form';
import {
  actionsOf,
  departureLimits,
  levelsOf,
  Passage,
  returnLimits,
  yearNameOf,
} from '../../services/path-rules';
import {
  AbsenceValues,
  ReenrolmentValues,
  StudentChangeApi,
} from '../../services/student-change-api';

type PathPanel =
  | { readonly kind: 'departure' | 'return' | 'path'; readonly line: Progression }
  | { readonly kind: 'enrol' };

const PANEL_TITLES: Readonly<Record<PathPanel['kind'], string>> = {
  departure: 'years.path.leave',
  return: 'years.path.comeBack',
  enrol: 'years.path.reenrol',
  path: 'years.path.choosePath',
};

/** Y5 : quel chemin cet étudiant a-t-il fait ? */
@Component({
  selector: 'app-student-progress',
  imports: [
    AbsenceForm,
    Button,
    ContentPage,
    EmptyState,
    ErrorState,
    FormPanel,
    FullNamePipe,
    Icon,
    LevelPath,
    PathYearCard,
    ReenrolmentForm,
    RouterLink,
    Skeleton,
    TextLink,
    TrainingPathForm,
    TranslocoPipe,
  ],
  templateUrl: './student-progress.html',
  providers: [FullNamePipe, LocalDatePipe],
})
export class StudentProgress {
  private readonly changeApi = inject(StudentChangeApi);
  private readonly structure = inject(SchoolStructure);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly names = inject(FullNamePipe);
  private readonly dates = inject(LocalDatePipe);
  private readonly transloco = inject(TranslocoService);

  readonly personId = input.required({ transform: numberAttribute });

  private readonly pathResource = inject(StudentPath).pathResource(this.personId);
  private readonly yearList = this.structure.yearsResource();
  private readonly resources = [this.pathResource, this.yearList];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  private readonly target = computed(() => studentTargetOf(valueOf(this.pathResource) ?? []));
  private readonly isStaff = computed(() =>
    this.account.can(PERMISSIONS.viewProgressions, this.target()),
  );
  /** De l'année la plus récente à la plus ancienne. */
  protected readonly path = computed(() => {
    const path = valueOf(this.pathResource);
    return path && newestFirst(this.isStaff() ? path : withoutReasons(path));
  });
  protected readonly name = computed(() => {
    const line = this.path()?.[0];
    return line ? this.names.transform(line) : '';
  });
  protected readonly isSelf = computed(() => this.account.user()?.personId === this.personId());
  protected readonly canOpenRecord = computed(
    () => this.isSelf() || this.account.has(PERMISSIONS.viewStudents),
  );

  /** L'étudiant et ses parents lisent le programme sans droit particulier. */
  protected readonly showsProgrammes = computed(
    () =>
      !this.isStaff() ||
      this.isSelf() ||
      this.account.can(PERMISSIONS.viewProgrammes, this.target()),
  );

  /** Toutes les marches jusqu'à la dernière classe, pour ceux qui peuvent lire la structure. */
  private readonly classList = this.structure.classesResource(() =>
    this.account.has(PERMISSIONS.viewStructure) ? this.target().departmentId : undefined,
  );
  protected readonly steps = computed<readonly PathStep[]>(() =>
    levelsOf(this.path() ?? [], valueOf(this.classList)?.items ?? null).map(
      ({ level, name, passages }) => ({
        id: level,
        name,
        detail: '',
        marks: passages.flatMap((passage) => this.marksOf(passage)),
        emptyText: this.text('structure.notReached'),
        reached: passages.length > 0,
      }),
    ),
  );

  private readonly today = calendarDayOf(new Date());
  protected readonly actions = computed(() => {
    const actions = actionsOf(this.path() ?? [], valueOf(this.yearList) ?? [], this.today);
    const canDecide = this.account.can(PERMISSIONS.decideResults, this.target());
    return {
      ...actions,
      departure: canDecide ? actions.departure : null,
      comeback: canDecide && actions.comeback,
      reenrolmentYears: this.account.can(PERMISSIONS.updateStudents, this.target())
        ? actions.reenrolmentYears
        : [],
      trainingPath:
        actions.trainingPath && this.account.can(PERMISSIONS.chooseTrainingPaths, this.target()),
    };
  });

  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<PathPanel>();
  protected readonly panelTitles = PANEL_TITLES;
  protected readonly limits = computed(() => {
    const open = this.panel.current();
    if (open?.kind === 'departure') {
      return departureLimits(open.line, this.today);
    }
    return open?.kind === 'return'
      ? returnLimits(open.line, this.today)
      : { start: this.today, end: this.today };
  });

  private readonly pathList = this.changeApi.trainingPathsResource(
    () => this.panel.current()?.kind === 'path',
  );
  protected readonly trainingPaths = computed(() => valueOf(this.pathList));

  private readonly enrols = computed(() => this.panel.current()?.kind === 'enrol');
  private readonly firstEnrolYearId = computed(() => this.actions().reenrolmentYears[0]?.id);
  private readonly enrolYearId = linkedSignal(() => this.firstEnrolYearId());
  private readonly siteList = this.structure.sitesResource(this.enrols);
  private readonly promotionList = this.structure.promotionsResource(() =>
    this.enrols() ? this.target().departmentId : undefined,
  );
  private readonly enrolClasses = this.structure.classesResource(() =>
    this.enrols() ? this.target().departmentId : undefined,
  );
  private readonly placementList = this.structure.yearPlacementsResource(() =>
    this.enrols() ? this.enrolYearId() : undefined,
  );
  protected readonly sites = computed(() => valueOf(this.siteList)?.items ?? null);
  protected readonly promotions = computed(() => {
    const promotions = valueOf(this.promotionList);
    const classes = valueOf(this.enrolClasses);
    const placements = valueOf(this.placementList);
    return promotions && classes && placements
      ? promotionChoices(promotions.items, classes.items, placements)
      : null;
  });
  /** Un refus, ou l'échec d'une liste dont le formulaire a besoin. */
  protected readonly formFailure = computed(
    () =>
      this.panel.failure() ??
      firstFailureOf([
        this.pathList,
        this.siteList,
        this.promotionList,
        this.enrolClasses,
        this.placementList,
      ]),
  );

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected chooseEnrolYear(yearId: number): void {
    this.enrolYearId.set(yearId);
  }

  protected leave(values: AbsenceValues): void {
    this.send(this.changeApi.leave(this.personId(), values), 'years.done.left');
  }

  protected comeBack(values: AbsenceValues): void {
    this.send(this.changeApi.comeBack(this.personId(), values), 'years.done.returned');
  }

  protected enrol(values: ReenrolmentValues): void {
    this.send(this.changeApi.enrol(this.personId(), values), 'years.done.reenrolled');
  }

  protected savePath(trainingPathId: number): void {
    this.send(
      this.changeApi.chooseTrainingPath(this.personId(), trainingPathId),
      'years.done.pathChosen',
    );
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  private send(call: ReturnType<StudentChangeApi['leave']>, doneKey: string): void {
    const name = this.name();
    void this.panel.run(
      call,
      () => {
        this.confirmation.show(doneKey, { name });
        this.reload();
      },
      // Le parcours a pu changer entre-temps, ou la réponse se perdre.
      () => this.reload(),
    );
  }

  private marksOf({ line, again, absences }: Passage): readonly StepMark[] {
    const result = YEAR_RESULT_LOOKS[line.result];
    return [
      {
        id: line.id,
        label: yearNameOf(line),
        note: this.text(again ? 'years.path.again' : result.key, {
          result: this.text(result.key),
        }),
        link: null,
        icon: again ? 'arrow-clockwise' : result.icon,
      },
      ...absences.map((absence, place) => ({
        // Les années ont des numéros positifs : un trou ne peut pas en prendre un.
        id: -(line.id * 100 + place),
        label: this.text('years.path.away'),
        note: this.text('years.path.awayDates', {
          start: this.dates.transform(absence.start),
          end: this.dates.transform(absence.end),
        }),
        link: null,
        icon: 'sign-out' as const,
        gap: true,
      })),
    ];
  }

  private text(key: string, params: Record<string, string> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
