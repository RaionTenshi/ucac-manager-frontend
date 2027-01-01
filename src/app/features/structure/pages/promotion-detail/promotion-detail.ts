import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { LevelPath } from '@shared/ui/organisms/level-path/level-path';
import { PathStep } from '@shared/ui/organisms/level-path/path-step';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { NameForm } from '../../components/organisms/name-form/name-form';
import {
  ClassOption,
  PlacementForm,
  PlacementValues,
} from '../../components/organisms/placement-form/placement-form';
import { Promotion } from '@core/school-structure/models/promotion';
import { DepartmentApi } from '../../services/department-api';
import { PlacementApi } from '../../services/placement-api';
import { expectedLevel, placementChoices } from '../../services/placement-rules';

const LONGEST_PROMOTION_NAME = 50;

type PromotionPanel =
  | { readonly kind: 'rename' | 'delete'; readonly promotion: Promotion }
  | { readonly kind: 'place'; readonly yearId: number; readonly correction: boolean }
  | { readonly kind: 'withdraw'; readonly year: AcademicYear };

/** P4 : le chemin suivi par une promotion, et sa prochaine classe. */
@Component({
  selector: 'app-promotion-detail',
  imports: [
    Breadcrumb,
    Button,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormPanel,
    Icon,
    LevelPath,
    NameForm,
    PlacementForm,
    RouterLink,
    RuleNotice,
    Skeleton,
    StatusChip,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './promotion-detail.html',
})
export class PromotionDetail {
  private readonly structure = inject(SchoolStructure);
  private readonly api = inject(DepartmentApi);
  private readonly placementApi = inject(PlacementApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);

  readonly departmentId = input.required({ transform: numberAttribute });
  readonly promotionId = input.required({ transform: numberAttribute });

  private readonly target = computed(() => ({
    departmentId: this.departmentId(),
    promotionId: this.promotionId(),
  }));
  protected readonly canCreate = computed(() =>
    this.account.can(PERMISSIONS.createStructure, this.target()),
  );
  protected readonly canUpdate = computed(() =>
    this.account.can(PERMISSIONS.updateStructure, this.target()),
  );
  protected readonly canDelete = computed(() =>
    this.account.can(PERMISSIONS.deleteStructure, this.target()),
  );

  protected readonly canViewProgrammes = computed(() =>
    this.account.can(PERMISSIONS.viewProgrammes, this.target()),
  );

  private readonly department = this.api.departmentResource(this.departmentId);
  private readonly promotion = this.api.promotionResource(this.departmentId, this.promotionId);
  private readonly classes = this.structure.classesResource(this.departmentId);
  /** Une classe quittée a pu être supprimée depuis. Leur liste demande le droit de supprimer. */
  private readonly deletedClasses = this.api.deletedClassesResource(() =>
    this.canDelete() ? this.departmentId() : undefined,
  );
  private readonly years = this.structure.yearsResource();
  private readonly placements = this.placementApi.promotionPlacementsResource(this.promotionId);

  /** L'année choisie dans le formulaire. Ses données ne sont lues que s'il est ouvert. */
  private readonly formYearId = signal<number | undefined>(undefined);
  private readonly formPlacements = this.structure.yearPlacementsResource(this.formYearId);
  private readonly promotions = this.structure.promotionsResource(() =>
    this.formYearId() === undefined ? undefined : this.departmentId(),
  );

  private readonly resources = [
    this.department,
    this.promotion,
    this.classes,
    this.deletedClasses,
    this.years,
    this.placements,
  ];

  protected readonly failure = computed(() => firstFailureOf(this.resources));
  protected readonly view = computed(() => {
    const department = valueOf(this.department);
    const promotion = valueOf(this.promotion);
    const classes = valueOf(this.classes)?.items;
    const years = valueOf(this.years);
    const placements = valueOf(this.placements);
    if (!department || !promotion || !classes || !years || !placements) {
      return null;
    }
    const allClasses = [...classes, ...(valueOf(this.deletedClasses)?.items ?? [])];
    const history = years.flatMap((year) => {
      const placement = placements.find((one) => one.academicYearId === year.id);
      const schoolClass = allClasses.find((one) => one.id === placement?.classId) ?? null;
      return placement ? [{ year, schoolClass, placementId: placement.id }] : [];
    });
    const editable = !promotion.deleted && !department.deleted;
    return {
      department,
      promotion,
      editable,
      classes,
      allClasses,
      years,
      placements,
      history,
      // La plus proche d'abord : c'est celle qu'on veut placer en premier.
      freeYears: years
        .filter((year) => year.state !== 'CLOSED' && !history.some((one) => one.year === year))
        .reverse(),
      openYears: years.filter((year) => year.state !== 'CLOSED').reverse(),
    };
  });
  protected readonly steps = computed<readonly PathStep[]>(() => {
    const view = this.view();
    return (view?.allClasses ?? [])
      .map((schoolClass) => ({
        schoolClass,
        passages: view?.history.filter((one) => one.schoolClass?.id === schoolClass.id) ?? [],
      }))
      .filter((one) => !one.schoolClass.deleted || one.passages.length > 0)
      .sort((a, b) => a.schoolClass.level - b.schoolClass.level)
      .map(({ schoolClass, passages }) => ({
        id: schoolClass.id,
        name: schoolClass.name,
        detail: schoolClass.deleted
          ? this.text('structure.deleted')
          : this.text('structure.cycle', { cycle: schoolClass.cycle }),
        marks: passages.map(({ year }) => ({
          id: year.id,
          label: year.name,
          note: year.state === 'PLANNED' ? this.text('structure.planned') : null,
          link: null,
        })),
        emptyText: this.text('structure.notReached'),
      }));
  });

  private readonly formSituation = computed(() => {
    const view = this.view();
    const year = view?.years.find((one) => one.id === this.formYearId());
    const yearPlacements = valueOf(this.formPlacements);
    return view && year && yearPlacements
      ? {
          promotionId: view.promotion.id,
          year,
          years: view.years,
          classes: view.classes,
          allClasses: view.allClasses,
          promotionPlacements: view.placements,
          yearPlacements,
        }
      : null;
  });
  protected readonly levelImposed = computed(() => {
    const situation = this.formSituation();
    return situation !== null && expectedLevel(situation) !== null;
  });
  protected readonly classOptions = computed<readonly ClassOption[] | null>(() => {
    const situation = this.formSituation();
    const promotions = valueOf(this.promotions)?.items;
    return situation && promotions
      ? placementChoices(situation).map(({ schoolClass, obstacle, occupantId }) => ({
          id: schoolClass.id,
          name: schoolClass.name,
          obstacle,
          occupant: promotions.find((one) => one.id === occupantId)?.name ?? '',
        }))
      : null;
  });
  /** Un échec du formulaire, ou de ce qu'il doit lire. */
  protected readonly formFailure = computed(
    () => this.panel.failure() ?? firstFailureOf([this.formPlacements, this.promotions]),
  );

  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<PromotionPanel>();
  protected readonly longestPromotionName = LONGEST_PROMOTION_NAME;

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected openPlacement(yearId: number, correction: boolean): void {
    this.chooseFormYear(yearId);
    this.panel.open({ kind: 'place', yearId, correction });
  }

  protected chooseFormYear(yearId: number): void {
    if (this.formYearId() === yearId) {
      // Quelqu'un a pu placer une autre promotion depuis la dernière ouverture.
      this.formPlacements.reload();
    }
    this.formYearId.set(yearId);
  }

  protected place({ yearId, classId }: PlacementValues): void {
    void this.panel.run(
      this.placementApi.place(this.promotionId(), yearId, classId),
      () => this.finish('structure.done.placed'),
      this.refused,
    );
  }

  protected withdraw(year: AcademicYear): void {
    void this.panel.run(
      this.placementApi.withdraw(this.promotionId(), year.id),
      () => this.finish('structure.done.withdrawn'),
      this.refused,
    );
  }

  protected rename(name: string): void {
    void this.panel.run(
      this.api.renamePromotion(this.departmentId(), this.promotionId(), name),
      () => this.finish('structure.done.saved', name),
      this.refused,
    );
  }

  protected delete(promotion: Promotion): void {
    void this.panel.run(this.api.deletePromotion(this.departmentId(), promotion.id), () => {
      this.confirmation.show('structure.done.promotionDeleted', { name: promotion.name });
      void this.router.navigate(['/structure/departments', this.departmentId()]);
    });
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  private readonly refused = (failure: ApiFailure): void => {
    // Quelqu'un l'a changé entre-temps : ce que montre la page n'est plus vrai.
    if (failure.code === 'ITEM_ARCHIVED' || failure.code === 'PLACEMENT_ALREADY_EXISTS') {
      this.reload();
      this.formPlacements.reload();
    }
  };

  private finish(key: string, name = this.view()?.promotion.name ?? ''): void {
    this.confirmation.show(key, { name });
    this.reload();
  }

  private text(key: string, params: Record<string, number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
