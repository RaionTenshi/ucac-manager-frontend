import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { Progression, YearResult } from '@core/progressions/models/progression';
import { YEAR_RESULT_LOOKS } from '@core/progressions/models/year-result-looks';
import { targetOf } from '@core/progressions/services/path-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { localeOf } from '@shared/models/language';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TableCell } from '@shared/ui/atoms/table-parts/table-cell';
import { TableRow } from '@shared/ui/atoms/table-parts/table-row';
import { ActionBar } from '@shared/ui/molecules/action-bar/action-bar';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { ChoiceOption } from '@shared/ui/molecules/choice-switch/choice-option';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { DisclosureSection } from '@shared/ui/molecules/disclosure-section/disclosure-section';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { DataTable } from '@shared/ui/organisms/data-table/data-table';
import { FlowBranch } from '@shared/ui/organisms/flow-diagram/flow-branch';
import { FlowDiagram } from '@shared/ui/organisms/flow-diagram/flow-diagram';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import {
  ResultColumns,
  ResultLine,
} from '../../components/organisms/result-columns/result-columns';
import { TrainingPathForm } from '../../components/organisms/training-path-form/training-path-form';
import { refusalKeyOf, RESULT_GROUP_KEYS } from '../../models/year-texts';
import { confirmInTurn } from '../../services/confirm-in-turn';
import { needsPath, nextWithoutPath } from '../../services/path-rules';
import { ResultApi } from '../../services/result-api';
import {
  LineFilter,
  matchesFilters,
  resultAddressOf,
  ResultFilters,
  resultFiltersFrom,
} from '../../services/result-filters';
import {
  confirmationGroups,
  possibleResults,
  progressByPromotion,
  refusedStudents,
  RESULT_ORDER,
} from '../../services/result-rules';
import { StudentChangeApi } from '../../services/student-change-api';

type ResultPanel =
  | {
      readonly kind: 'decide';
      readonly studentIds: readonly number[];
      readonly result: YearResult;
    }
  | { readonly kind: 'confirm'; readonly studentIds: ReadonlySet<number> }
  | { readonly kind: 'path'; readonly line: Progression };

/** Y2 : que devient chaque étudiant d'une promotion ? */
@Component({
  selector: 'app-year-results',
  imports: [
    ActionBar,
    Breadcrumb,
    Button,
    ButtonLink,
    ChoiceSwitch,
    ConfirmDialog,
    ContentPage,
    DataTable,
    DisclosureSection,
    EmptyState,
    ErrorState,
    FlowDiagram,
    FormField,
    FormPanel,
    FullNamePipe,
    Icon,
    LocalNumberPipe,
    ResultColumns,
    RouterLink,
    RuleNotice,
    SelectInput,
    Skeleton,
    TableCell,
    TableRow,
    TrainingPathForm,
    TranslocoPipe,
  ],
  templateUrl: './year-results.html',
  providers: [FullNamePipe],
})
export class YearResults {
  private readonly api = inject(ResultApi);
  private readonly changeApi = inject(StudentChangeApi);
  private readonly structure = inject(SchoolStructure);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly names = inject(FullNamePipe);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Absent de l'adresse du menu : la page montre alors l'année ouverte. */
  readonly yearId = input<string>();

  private readonly address = toSignal(this.route.queryParams, { initialValue: {} });
  protected readonly filters = computed(() => resultFiltersFrom(this.address()));

  private readonly yearList = this.structure.yearsResource();
  protected readonly yearsLoaded = computed(() => valueOf(this.yearList) !== null);
  protected readonly year = computed(() => {
    const asked = this.yearId();
    return valueOf(this.yearList)?.find((one) =>
      asked === undefined ? one.state === 'OPEN' : one.id === Number(asked),
    );
  });
  protected readonly isOpen = computed(() => this.year()?.state === 'OPEN');

  private readonly countList = this.api.countsResource(() => this.year()?.id);
  protected readonly promotions = computed(() => {
    const counts = valueOf(this.countList);
    return counts && progressByPromotion(counts);
  });
  /** Celle de l'adresse. Sinon la première où il reste quelqu'un à décider. */
  protected readonly promotion = computed(() => {
    const promotions = this.promotions() ?? [];
    return (
      promotions.find((one) => one.promotionId === this.filters().promotionId) ??
      promotions.find((one) => one.undecided > 0) ??
      promotions[0]
    );
  });

  private readonly lineList = this.api.promotionLines(() => {
    const yearId = this.year()?.id;
    const promotionId = this.promotion()?.promotionId;
    return yearId !== undefined && promotionId !== undefined ? { yearId, promotionId } : undefined;
  });
  protected readonly lines = this.lineList.items;
  protected readonly lineFailure = computed(() => firstFailureOf(this.lineList.resources));
  private readonly resources = [this.yearList, this.countList];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  /** Pour savoir s'il existe une classe plus haute. Sans le droit de la lire, on propose tout. */
  private readonly classList = this.structure.classesResource(() =>
    this.account.has(PERMISSIONS.viewStructure) ? this.lines()?.[0]?.departmentId : undefined,
  );
  protected readonly results = computed(() => {
    const level = this.lines()?.[0]?.level;
    return level === undefined
      ? []
      : possibleResults(level, valueOf(this.classList)?.items ?? null);
  });

  protected readonly branches = computed<readonly FlowBranch<YearResult>[]>(() =>
    RESULT_ORDER.map((result) => {
      const count = this.promotion()?.counts[result] ?? 0;
      return {
        value: result,
        label: this.text(RESULT_GROUP_KEYS[result]),
        count,
        countText: count.toLocaleString(localeOf(this.transloco.activeLang())),
      };
    }),
  );
  protected readonly columns = computed(() => [
    this.text('years.results.result'),
    this.text('years.results.students'),
  ]);

  protected readonly lineFilters = computed<readonly ChoiceOption<LineFilter>[]>(() => {
    const lines = this.lines() ?? [];
    const count = (only: LineFilter) =>
      lines.filter((line) => matchesFilters(line, { result: null, only })).length;
    const options: ChoiceOption<LineFilter>[] = [
      { value: 'all', label: this.text('years.results.all', { count: count('all') }) },
    ];
    if (count('confirm') > 0 || this.filters().only === 'confirm') {
      options.push({
        value: 'confirm',
        label: this.text('years.results.onlyConfirm', { count: count('confirm') }),
      });
    }
    if (lines.some((line) => line.hasSpecialties)) {
      options.push({
        value: 'noPath',
        label: this.text('years.results.onlyNoPath', { count: count('noPath') }),
      });
    }
    return options;
  });
  protected readonly shownLines = computed<readonly ResultLine[]>(() =>
    (this.lines() ?? [])
      .filter((line) => matchesFilters(line, this.filters()))
      .map((line) => ({
        line,
        // Un étudiant parti ne change pas de résultat ici, mais son départ peut se confirmer.
        selectable: this.canDecide(line) && (line.result !== 'LEFT' || line.toConfirm),
        canChoosePath:
          this.isOpen() &&
          line.hasSpecialties &&
          line.result !== 'LEFT' &&
          this.account.can(PERMISSIONS.chooseTrainingPaths, targetOf(line)),
      })),
  );
  /** Ceux que « Tout confirmer » concerne. */
  protected readonly confirmable = computed(() =>
    (this.lines() ?? []).filter((line) => line.toConfirm && this.canDecide(line)),
  );

  /** Ce que montre la page, en un seul texte : relire la même liste ne le change pas. */
  private readonly shownList = computed(() => {
    const { result, only } = this.filters();
    return [this.year()?.id, this.promotion()?.promotionId, result, only].join('/');
  });
  /** Les étudiants cochés. Montrer une autre liste vide le choix : on ne coche pas à l'aveugle. */
  protected readonly chosen = linkedSignal<string, ReadonlySet<number>>({
    source: this.shownList,
    computation: () => new Set(),
  });
  protected readonly chosenLines = computed(() =>
    (this.lines() ?? []).filter((line) => this.chosen().has(line.personId)),
  );
  protected readonly chosenToConfirm = computed(() =>
    this.chosenLines().filter((line) => line.toConfirm),
  );
  protected readonly chosenHasLeft = computed(() =>
    this.chosenLines().some((line) => line.result === 'LEFT'),
  );
  protected readonly chosenResult = signal<YearResult | null>(null);

  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<ResultPanel>();
  private readonly pathList = this.changeApi.trainingPathsResource(
    () => this.panel.current()?.kind === 'path',
  );
  protected readonly trainingPaths = computed(() => valueOf(this.pathList));
  protected readonly pathFailure = computed(
    () => this.panel.failure() ?? firstFailureOf([this.pathList]),
  );
  /** Le prochain étudiant sans PFI, si celui du panneau n'en avait pas non plus. */
  protected readonly nextStudent = computed(() => {
    const open = this.panel.current();
    return open?.kind === 'path' && needsPath(open.line)
      ? nextWithoutPath(this.choosableLines(), open.line.personId)
      : null;
  });
  private readonly choosableLines = computed(() =>
    (this.lines() ?? []).filter((line) =>
      this.account.can(PERMISSIONS.chooseTrainingPaths, targetOf(line)),
    ),
  );
  /** Ce qu'il reste à confirmer. Après un refus au milieu, seulement ceux qui ne le sont pas encore. */
  protected readonly toConfirmNow = computed(() => {
    const open = this.panel.current();
    return open?.kind === 'confirm'
      ? this.confirmable().filter((line) => open.studentIds.has(line.personId))
      : [];
  });
  protected readonly confirmSummary = computed(() =>
    RESULT_ORDER.map((result) => ({
      result,
      label: this.text(YEAR_RESULT_LOOKS[result].key),
      count: this.toConfirmNow().filter((line) => line.result === result).length,
    })).filter((one) => one.count > 0),
  );
  protected readonly looks = YEAR_RESULT_LOOKS;
  protected readonly groupKeys = RESULT_GROUP_KEYS;

  /** Chaque étudiant refusé, avec la raison. */
  protected readonly refusals = computed(() => {
    const open = this.panel.current();
    const failure = this.panel.failure();
    if (!failure || open?.kind !== 'decide') {
      return [];
    }
    return refusedStudents(failure, open.studentIds).map(({ personId, code }) => {
      const line = this.lines()?.find((one) => one.personId === personId);
      return {
        message: this.text('years.refusal.named', {
          name: line ? this.names.transform(line) : '',
          reason: this.text(refusalKeyOf(code)),
        }),
      };
    });
  });

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected update(change: Partial<ResultFilters>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: resultAddressOf({
        ...this.filters(),
        promotionId: this.promotion()?.promotionId ?? null,
        ...change,
      }),
    });
  }

  /** Le filtre d'une promotion n'a pas de sens pour une autre. */
  protected choosePromotion(id: string): void {
    this.update({ promotionId: Number(id), result: null, only: 'all' });
  }

  protected toggle(personId: number): void {
    this.toggleAll({ ids: [personId], chosen: !this.chosen().has(personId) });
  }

  protected toggleAll({ ids, chosen }: { ids: readonly number[]; chosen: boolean }): void {
    const next = new Set(this.chosen());
    ids.forEach((id) => (chosen ? next.add(id) : next.delete(id)));
    this.chosen.set(next);
  }

  protected clearChoice(): void {
    this.chosen.set(new Set());
  }

  protected chooseResult(value: string): void {
    this.chosenResult.set(this.results().find((one) => one === value) ?? null);
  }

  protected askDecision(): void {
    const result = this.chosenResult();
    if (result) {
      this.panel.open({ kind: 'decide', studentIds: [...this.chosen()], result });
    }
  }

  protected askConfirmation(lines: readonly Progression[]): void {
    this.panel.open({ kind: 'confirm', studentIds: new Set(lines.map((one) => one.personId)) });
  }

  protected decide(studentIds: readonly number[], result: YearResult): void {
    const yearId = this.year()?.id;
    if (yearId === undefined) {
      return;
    }
    void this.panel.run(
      this.api.decide(yearId, studentIds, result),
      () => {
        this.confirmation.show('years.done.decided', { count: String(studentIds.length) });
        this.clearChoice();
        this.chosenResult.set(null);
        this.reload();
      },
      this.refused,
    );
  }

  protected confirm(): void {
    const yearId = this.year()?.id;
    const lines = this.toConfirmNow();
    if (yearId === undefined || lines.length === 0) {
      return;
    }
    void this.panel.run(
      confirmInTurn(confirmationGroups(lines), (group) =>
        this.api.decide(yearId, group.studentIds, group.result),
      ),
      () => {
        this.confirmation.show('years.done.confirmed', { count: String(lines.length) });
        this.clearChoice();
        this.reload();
      },
      // Une partie est peut-être déjà confirmée : la liste relue le dira.
      () => this.reload(),
    );
  }

  protected choosePath(line: Progression): void {
    this.panel.open({ kind: 'path', line });
  }

  protected savePath(line: Progression, trainingPathId: number): void {
    const next = this.nextStudent();
    void this.panel.run(
      this.changeApi.chooseTrainingPath(line.personId, trainingPathId),
      () => {
        this.confirmation.show('years.done.pathChosen', { name: this.names.transform(line) });
        this.reload();
        if (next) {
          this.choosePath(next);
        }
      },
      this.refused,
    );
  }

  protected reload(): void {
    reloadAll([...this.resources, ...this.lineList.resources]);
  }

  /** L'année a pu être fermée, ou la réponse se perdre : on relit avant de proposer autre chose. */
  private readonly refused = (failure: ApiFailure): void => {
    if (failure.code !== 'RESULT_NOT_POSSIBLE') {
      this.reload();
    }
  };

  private canDecide(line: Progression): boolean {
    return this.isOpen() && this.account.can(PERMISSIONS.decideResults, targetOf(line));
  }

  private text(key: string, params: Record<string, string | number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
