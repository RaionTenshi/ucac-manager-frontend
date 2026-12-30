import { Component, computed, inject, input, numberAttribute } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { currentYearOf } from '@core/academic-years/services/year-reading';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { toRouteId } from '@core/routing/route-id';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { LevelPath } from '@shared/ui/organisms/level-path/level-path';
import { PathStep, StepMark } from '@shared/ui/organisms/level-path/path-step';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { ClassCard } from '../../components/molecules/class-card/class-card';
import { ClassForm } from '../../components/organisms/class-form/class-form';
import { NameForm } from '../../components/organisms/name-form/name-form';
import { Department } from '@core/school-structure/models/department';
import { SchoolClass, SchoolClassValues } from '@core/school-structure/models/school-class';
import { ClassOccupant, occupantsOf, unplacedAmong } from '../../services/class-occupants';
import { DepartmentApi } from '../../services/department-api';

const LONGEST_DEPARTMENT_NAME = 100;
const LONGEST_PROMOTION_NAME = 50;

type DepartmentPanel =
  | { readonly kind: 'rename'; readonly department: Department }
  | { readonly kind: 'delete'; readonly department: Department }
  | { readonly kind: 'new-promotion' }
  | { readonly kind: 'new-class' }
  | { readonly kind: 'edit-class'; readonly schoolClass: SchoolClass }
  | { readonly kind: 'delete-class'; readonly schoolClass: SchoolClass };

/** P2 : où en est chaque promotion dans le parcours du département. */
@Component({
  selector: 'app-department-detail',
  imports: [
    Breadcrumb,
    Button,
    ClassCard,
    ClassForm,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormField,
    FormPanel,
    Icon,
    LevelPath,
    NameForm,
    RouterLink,
    RuleNotice,
    SelectInput,
    Skeleton,
    StatusChip,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './department-detail.html',
})
export class DepartmentDetail {
  private readonly structure = inject(SchoolStructure);
  private readonly api = inject(DepartmentApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);

  readonly departmentId = input.required({ transform: numberAttribute });
  /** L'année regardée, lue dans l'adresse : `?year=12`. */
  readonly year = input(undefined, { transform: toRouteId });

  private readonly department = this.api.departmentResource(this.departmentId);
  private readonly classes = this.structure.classesResource(this.departmentId);
  private readonly promotions = this.structure.promotionsResource(this.departmentId);
  private readonly years = this.structure.yearsResource();

  private readonly chosenYear = computed(() => {
    const years = valueOf(this.years) ?? [];
    return years.find((one) => one.id === this.year()) ?? currentYearOf(years);
  });
  private readonly placements = this.structure.yearPlacementsResource(() => this.chosenYear()?.id);

  protected readonly canDelete = computed(() =>
    this.account.can(PERMISSIONS.deleteStructure, { departmentId: this.departmentId() }),
  );
  /**
   * Une année passée peut contenir des éléments supprimés depuis. Le serveur ne donne leur liste
   * qu'à ceux qui ont le droit de supprimer.
   */
  private readonly past = computed(() =>
    this.canDelete() && this.chosenYear()?.state === 'CLOSED' ? this.departmentId() : undefined,
  );
  private readonly deletedClasses = this.api.deletedClassesResource(this.past);
  private readonly deletedPromotions = this.api.deletedPromotionsResource(this.past);

  private readonly resources = [
    this.department,
    this.classes,
    this.promotions,
    this.years,
    this.placements,
    this.deletedClasses,
    this.deletedPromotions,
  ];

  protected readonly failure = computed(() => firstFailureOf(this.resources));
  protected readonly view = computed(() => {
    const department = valueOf(this.department);
    const classes = valueOf(this.classes);
    const promotions = valueOf(this.promotions);
    const years = valueOf(this.years);
    return department && classes && promotions && years
      ? { department, classes, promotions, years, year: this.chosenYear() }
      : null;
  });
  /** Qui est où cette année-là. `null` pendant le chargement d'une autre année. */
  protected readonly situation = computed(() => {
    const view = this.view();
    const placements = view?.year ? valueOf(this.placements) : [];
    if (!view || !placements) {
      return null;
    }
    const occupants = occupantsOf(
      [...view.classes.items, ...(valueOf(this.deletedClasses)?.items ?? [])],
      [...view.promotions.items, ...(valueOf(this.deletedPromotions)?.items ?? [])],
      placements,
    );
    return {
      steps: occupants.map((one) => this.toStep(one)),
      occupants: occupants.filter((one) => !one.schoolClass.deleted),
      unplaced: unplacedAmong(view.promotions.items, placements),
    };
  });

  protected readonly canCreate = computed(() =>
    this.account.can(PERMISSIONS.createStructure, { departmentId: this.departmentId() }),
  );
  protected readonly canUpdate = computed(() =>
    this.account.can(PERMISSIONS.updateStructure, { departmentId: this.departmentId() }),
  );
  /** Supprimer tout le département demande une portée « toute l'école ». */
  protected readonly canDeleteDepartment = computed(() =>
    this.account.can(PERMISSIONS.deleteStructure, {}),
  );
  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<DepartmentPanel>();
  protected readonly longestDepartmentName = LONGEST_DEPARTMENT_NAME;
  protected readonly longestPromotionName = LONGEST_PROMOTION_NAME;

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected chooseYear(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      void this.router.navigate([], { queryParams: { year: event.target.value } });
    }
  }

  protected rename(department: Department, name: string): void {
    void this.panel.run(
      this.api.renameDepartment(department.id, name),
      (saved) => this.finish('structure.done.saved', saved.name),
      this.refused,
    );
  }

  protected delete(department: Department): void {
    void this.panel.run(this.api.deleteDepartment(department.id), () => {
      this.confirmation.show('structure.done.departmentDeleted', { name: department.name });
      void this.router.navigate(['/structure']);
    });
  }

  protected createPromotion(name: string): void {
    void this.panel.run(
      this.api.createPromotion(this.departmentId(), name),
      (saved) => this.finish('structure.done.promotionCreated', saved.name),
      this.refused,
    );
  }

  protected createClass(values: SchoolClassValues): void {
    void this.panel.run(
      this.api.createClass(this.departmentId(), values),
      (saved) => this.finish('structure.done.classCreated', saved.name),
      this.refused,
    );
  }

  protected updateClass(schoolClass: SchoolClass, values: SchoolClassValues): void {
    void this.panel.run(
      this.api.updateClass(this.departmentId(), schoolClass.id, values),
      (saved) => this.finish('structure.done.saved', saved.name),
      this.refused,
    );
  }

  protected deleteClass(schoolClass: SchoolClass): void {
    void this.panel.run(
      this.api.deleteClass(this.departmentId(), schoolClass.id),
      () => this.finish('structure.done.classDeleted', schoolClass.name),
      this.refused,
    );
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  private readonly refused = (failure: ApiFailure): void => {
    // Quelqu'un l'a supprimé entre-temps : ce que montre la page n'est plus vrai.
    if (failure.code === 'ITEM_ARCHIVED') {
      this.reload();
    }
  };

  private finish(key: string, name: string): void {
    this.confirmation.show(key, { name });
    this.reload();
  }

  private toStep({ schoolClass, promotionId, promotion }: ClassOccupant): PathStep {
    const marks: StepMark[] = [];
    if (promotionId !== null) {
      marks.push({
        id: promotionId,
        label: promotion?.name ?? this.text('structure.deletedPromotion'),
        note: promotion?.deleted ? this.text('structure.deleted') : null,
        link: promotion
          ? `/structure/departments/${this.departmentId()}/promotions/${promotionId}`
          : null,
      });
    }
    return {
      id: schoolClass.id,
      name: schoolClass.name,
      detail: schoolClass.deleted
        ? this.text('structure.deleted')
        : this.text('structure.cycle', { cycle: schoolClass.cycle }),
      marks,
      emptyText: this.text('structure.noPromotion'),
    };
  }

  private text(key: string, params: Record<string, number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
