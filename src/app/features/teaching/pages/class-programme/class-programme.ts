import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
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
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { BlockMap } from '@shared/ui/organisms/block-map/block-map';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import {
  ProgrammeChange,
  ProgrammeForm,
  ProgrammeFormValues,
} from '../../components/organisms/programme-form/programme-form';
import { ProgrammeUnit } from '../../models/programme-unit';
import { ClassChoice } from '../../services/class-choice';
import { ProgrammeApi } from '../../services/programme-api';
import { ProgrammeMap } from '../../services/programme-map';
import { bySemester, semestersOfLevel, unitChoices } from '../../services/programme-reading';
import { TeachingUnitApi } from '../../services/teaching-unit-api';

type ProgrammePanel =
  | { readonly kind: 'add'; readonly unit: null }
  /** `choose` : que faire de cette UE ? */
  | { readonly kind: 'choose' | 'move' | 'replace' | 'remove'; readonly unit: ProgrammeUnit };

const PANEL_TITLES: Readonly<Record<ProgrammePanel['kind'], string>> = {
  add: 'teaching.programme.add',
  choose: 'common.editNamed',
  move: 'teaching.programme.moveNamed',
  replace: 'teaching.programme.replaceNamed',
  remove: 'teaching.programme.removeNamed',
};

/** Ces refus disent que la page n'est plus à jour : quelqu'un a changé la même chose. */
const STALE_CODES: readonly (string | null)[] = ['RESOURCE_NOT_FOUND', 'CATALOGUE_ITEM_ARCHIVED'];

/** P6 : ce que suit une classe, semestre par semestre, et comment le changer. */
@Component({
  selector: 'app-class-programme',
  imports: [
    BlockMap,
    Button,
    ChoiceSwitch,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormField,
    FormPanel,
    Icon,
    ProgrammeForm,
    RouterLink,
    RuleNotice,
    SelectInput,
    Skeleton,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './class-programme.html',
})
export class ClassProgramme {
  private readonly api = inject(ProgrammeApi);
  private readonly map = inject(ProgrammeMap);
  private readonly structure = inject(SchoolStructure);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly router = inject(Router);

  /** Lus dans l'adresse : `/programme/31?year=12`. Sans classe, on montre la première. */
  readonly placementId = input(undefined, { transform: toRouteId });
  readonly year = input(undefined, { transform: toRouteId });
  readonly student = input(undefined, { transform: toRouteId });

  protected readonly choice = new ClassChoice({
    placementId: this.placementId,
    yearId: this.year,
    studentId: this.student,
  });
  protected readonly shown = this.choice.shown;
  protected readonly classOptions = computed(() =>
    (this.choice.classes() ?? []).map((one) => ({
      value: String(one.placementId),
      label: this.choice.isStaffView() ? one.className : `${one.className} · ${one.yearName}`,
    })),
  );

  private readonly programme = this.api.programmeResource(
    () => this.placementId() ?? this.shown()?.placementId,
  );
  private readonly semesterList = this.api.semestersResource(() => true);
  private readonly resources = [...this.choice.resources, this.programme, this.semesterList];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  private readonly semesters = computed(() => valueOf(this.semesterList) ?? []);
  protected readonly usualSemesters = computed(() =>
    semestersOfLevel(this.semesters(), this.shown()?.level ?? 0),
  );
  protected readonly otherSemesters = computed(() =>
    this.semesters().filter((one) => !this.usualSemesters().includes(one)),
  );
  /** Une année fermée ne change plus (GEN-06). */
  protected readonly editable = computed(() => {
    const shown = this.shown();
    return (
      shown !== null &&
      shown.yearState !== 'CLOSED' &&
      this.account.can(PERMISSIONS.updateProgrammes, shown.target)
    );
  });
  protected readonly canSeeGroups = computed(() => {
    const shown = this.shown();
    return shown !== null && this.account.can(PERMISSIONS.viewGroups, shown.target);
  });
  /** La carte à dessiner. `null` pendant la lecture. */
  protected readonly columns = computed(() => {
    const programme = valueOf(this.programme);
    return programme && this.choice.classes() && valueOf(this.semesterList)
      ? this.map.columnsOf(
          bySemester(programme, this.semesters(), this.shown()?.level ?? 0),
          this.shown(),
          this.editable(),
        )
      : null;
  });
  protected readonly isEmpty = computed(() => valueOf(this.programme)?.length === 0);
  /** Aucune classe à montrer, et aucune demandée. */
  protected readonly nothingToShow = computed(
    () => this.choice.classes()?.length === 0 && this.placementId() === undefined,
  );

  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<ProgrammePanel>();
  protected readonly panelTitles = PANEL_TITLES;
  /** Les crédits se complètent dans le catalogue, et seulement par qui peut le changer. */
  protected readonly canCompleteCredits = computed(
    () =>
      this.account.has(PERMISSIONS.viewCourses) &&
      this.account.can(PERMISSIONS.updateCourses, {}) &&
      (valueOf(this.programme) ?? []).some((unit) => unit.credits === null),
  );
  /** Choisir une UE demande de lire le catalogue. */
  protected readonly canPickUnits = computed(() => this.account.has(PERMISSIONS.viewCourses));
  private readonly catalogue = inject(TeachingUnitApi).everyUnit(
    () => this.canPickUnits() && ['add', 'replace'].includes(this.panel.current()?.kind ?? ''),
  );
  protected readonly catalogueFailure = computed(() => firstFailureOf(this.catalogue.resources));
  protected readonly unitChoices = computed(() => {
    const units = this.catalogue.items();
    const replaced = this.panel.current()?.unit ?? null;
    return units && unitChoices(units, valueOf(this.programme) ?? [], replaced);
  });
  private readonly specialtyList = this.structure.specialtiesResource(
    () => this.editable() && (this.shown()?.hasSpecialties ?? false),
  );
  /** `null` pendant la lecture : sans elles, une UE irait à toute la classe sans le demander. */
  protected readonly specialties = computed(() => {
    if (!this.shown()?.hasSpecialties) {
      return [];
    }
    const chosen = this.panel.current()?.unit?.specialties ?? [];
    const items = valueOf(this.specialtyList)?.items;
    // Une spécialité supprimée depuis reste visible sur l'UE qui la suit, pour pouvoir l'enlever.
    return items
      ? [...items, ...chosen.filter((one) => !items.some((other) => other.id === one.id))]
      : null;
  });
  protected readonly specialtyFailure = computed(() => firstFailureOf([this.specialtyList]));

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected chooseYear(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      void this.router.navigate(['/programme'], { queryParams: { year: event.target.value } });
    }
  }

  protected chooseClass(placementId: string): void {
    void this.router.navigate(['/programme', placementId], { queryParamsHandling: 'preserve' });
  }

  protected chooseClassFrom(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.chooseClass(event.target.value);
    }
  }

  protected openUnit(unitId: number): void {
    const unit = valueOf(this.programme)?.find((one) => one.unitId === unitId);
    if (unit) {
      this.panel.open({ kind: 'choose', unit });
    }
  }

  protected save(placementId: number, change: ProgrammeChange, values: ProgrammeFormValues): void {
    const { unitId, place } = values;
    const unit = this.panel.current()?.unit;
    if (change === 'add') {
      const name = this.unitChoices()?.find((one) => one.id === unitId)?.number ?? '';
      this.send(this.api.add(placementId, unitId, place), 'teaching.done.added', name);
    } else if (unit && change === 'move') {
      const moved = this.api.move(placementId, unit.unitId, place);
      this.send(moved, 'teaching.done.moved', unit.number);
    } else if (unit) {
      const replaced = this.api.replace(placementId, unit.unitId, unitId);
      this.send(replaced, 'teaching.done.replaced', unit.number);
    }
  }

  protected remove(placementId: number, unit: ProgrammeUnit): void {
    this.send(this.api.remove(placementId, unit.unitId), 'teaching.done.removed', unit.number);
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  protected reloadChoices(): void {
    reloadAll([...this.catalogue.resources, this.specialtyList]);
  }

  /** Chaque changement rend le programme entier : la page le montre sans le relire. */
  private send(action: ReturnType<ProgrammeApi['add']>, doneKey: string, name: string): void {
    void this.panel.run(
      action,
      (programme) => {
        this.programme.set(programme);
        this.confirmation.show(doneKey, { name });
      },
      this.refused,
    );
  }

  private readonly refused = (failure: ApiFailure): void => {
    if (STALE_CODES.includes(failure.code)) {
      this.programme.reload();
      reloadAll(this.catalogue.resources);
    }
  };
}
