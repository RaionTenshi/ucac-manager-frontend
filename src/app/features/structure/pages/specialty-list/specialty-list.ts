import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { toRouteId } from '@core/routing/route-id';
import { Specialty, SpecialtyValues } from '@core/school-structure/models/specialty';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { LevelPath } from '@shared/ui/organisms/level-path/level-path';
import { PathStep } from '@shared/ui/organisms/level-path/path-step';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { SpecialtyCard } from '../../components/molecules/specialty-card/specialty-card';
import { SpecialtyForm } from '../../components/organisms/specialty-form/specialty-form';
import { SpecialtyApi } from '../../services/specialty-api';

type SpecialtyPanel =
  { readonly kind: 'new' } | { readonly kind: 'edit' | 'delete'; readonly specialty: Specialty };

/** P5 : les spécialités, et les classes où l'on choisit la sienne. */
@Component({
  selector: 'app-specialty-list',
  imports: [
    Breadcrumb,
    Button,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormField,
    FormPanel,
    Icon,
    LevelPath,
    RuleNotice,
    SelectInput,
    Skeleton,
    SpecialtyCard,
    SpecialtyForm,
    TranslocoPipe,
  ],
  templateUrl: './specialty-list.html',
})
export class SpecialtyList {
  private readonly structure = inject(SchoolStructure);
  private readonly api = inject(SpecialtyApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);

  /** Le département dont on montre les classes, lu dans l'adresse : `?department=1`. */
  readonly department = input(undefined, { transform: toRouteId });

  private readonly specialties = this.structure.specialtiesResource();
  private readonly departments = this.structure.departmentsResource();
  protected readonly shownDepartmentId = computed(() => {
    const items = valueOf(this.departments)?.items;
    return (items?.find((one) => one.id === this.department()) ?? items?.[0])?.id;
  });
  private readonly classes = this.structure.classesResource(this.shownDepartmentId);
  private readonly resources = [this.specialties, this.departments, this.classes];

  protected readonly failure = computed(() => firstFailureOf(this.resources));
  protected readonly view = computed(() => {
    const specialties = valueOf(this.specialties);
    const departments = valueOf(this.departments)?.items;
    return specialties && departments ? { specialties, departments } : null;
  });
  protected readonly steps = computed<readonly PathStep[] | null>(() => {
    if (this.shownDepartmentId() === undefined) {
      return [];
    }
    const classes = valueOf(this.classes)?.items;
    return classes
      ? [...classes]
          .sort((a, b) => a.level - b.level)
          .map((one) => ({
            id: one.id,
            name: one.name,
            detail: this.text('structure.cycle', { cycle: one.cycle }),
            marks: one.hasSpecialties
              ? [{ id: one.id, label: this.text('structure.choice'), note: null, link: null }]
              : [],
            emptyText: this.text('structure.withoutSpecialties'),
          }))
      : null;
  });

  protected readonly canCreate = computed(() => this.account.can(PERMISSIONS.createStructure, {}));
  protected readonly canUpdate = computed(() => this.account.can(PERMISSIONS.updateStructure, {}));
  protected readonly canDelete = computed(() => this.account.can(PERMISSIONS.deleteStructure, {}));
  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<SpecialtyPanel>();

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected chooseDepartment(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      void this.router.navigate([], { queryParams: { department: event.target.value } });
    }
  }

  protected create(values: SpecialtyValues): void {
    void this.panel.run(
      this.api.create(values),
      (saved) => this.finish('structure.done.specialtyCreated', saved.name),
      this.refused,
    );
  }

  protected update(specialty: Specialty, values: SpecialtyValues): void {
    void this.panel.run(
      this.api.update(specialty.id, values),
      (saved) => this.finish('structure.done.saved', saved.name),
      this.refused,
    );
  }

  protected delete(specialty: Specialty): void {
    void this.panel.run(
      this.api.delete(specialty.id),
      () => this.finish('structure.done.specialtyDeleted', specialty.name),
      this.refused,
    );
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  private readonly refused = (failure: ApiFailure): void => {
    // Quelqu'un l'a supprimée entre-temps : ce que montre la page n'est plus vrai.
    if (failure.code === 'ITEM_ARCHIVED') {
      this.reload();
    }
  };

  private finish(key: string, name: string): void {
    this.confirmation.show(key, { name });
    this.reload();
  }

  private text(key: string, params: Record<string, number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
