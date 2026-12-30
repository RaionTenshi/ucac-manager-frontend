import {
  booleanAttribute,
  Component,
  computed,
  input,
  linkedSignal,
  output,
  untracked,
} from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { Department } from '@core/school-structure/models/department';
import { Site } from '@core/school-structure/models/site';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { Labelled } from '../../../models/labelled';
import { EnrolmentValues } from '../../../models/student';

const LONGEST_MATRICULE = 50;

/** Où arrive un étudiant : son matricule, l'année, la promotion et le site (USR-04, USR-05). */
@Component({
  selector: 'app-enrolment-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './enrolment-form.html',
})
export class EnrolmentForm {
  /** Une saisie déjà faite, pour la retrouver en revenant en arrière. */
  readonly saved = input<EnrolmentValues | null>(null);
  /** Les années prévues ou ouverte. Celle qu'on propose vient d'abord. */
  readonly years = input.required<readonly AcademicYear[]>();
  readonly departments = input.required<readonly Department[]>();
  readonly initialDepartmentId = input.required<number>();
  /** Seulement celles qui ont une classe cette année-là. `null` pendant leur chargement. */
  readonly promotions = input.required<readonly Labelled[] | null>();
  readonly sites = input.required<readonly Site[]>();
  readonly submitLabel = input.required<string>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly chooseYear = output<number>();
  readonly chooseDepartment = output<number>();
  readonly save = output<EnrolmentValues>();
  readonly abandon = output();

  // Une liste de choix ne donne que du texte. `untracked` : changer de département ne doit pas
  // effacer le reste de la saisie.
  private readonly values = linkedSignal(() => {
    const saved = this.saved();
    const sites = this.sites();
    const onlySite = sites.length === 1 ? sites[0]?.id : undefined;
    return {
      matricule: saved?.matricule ?? '',
      yearId: textOf(saved?.academicYearId ?? this.years()[0]?.id),
      departmentId: textOf(untracked(this.initialDepartmentId)),
      promotionId: textOf(saved?.promotionId),
      siteId: textOf(saved?.siteId ?? onlySite),
    };
  });
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.matricule, LONGEST_MATRICULE);
    required(path.yearId);
    required(path.promotionId);
    required(path.siteId);
  });

  protected readonly matriculeRefusal = computed(() =>
    refusalFor(this.failure(), 'MATRICULE_ALREADY_USED'),
  );
  protected readonly promotionRefusal = computed(() =>
    refusalFor(this.failure(), 'PROMOTION_NOT_PLACED'),
  );
  protected readonly refusal = computed(() =>
    this.matriculeRefusal() || this.promotionRefusal() ? null : this.failure(),
  );

  /** Les promotions possibles dépendent de l'année et du département : on oublie celle choisie. */
  protected changeYear(): void {
    this.forgetPromotion();
    this.chooseYear.emit(Number(this.values().yearId));
  }

  protected changeDepartment(): void {
    this.forgetPromotion();
    this.chooseDepartment.emit(Number(this.values().departmentId));
  }

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { matricule, yearId, promotionId, siteId } = this.values();
      this.save.emit({
        matricule: matricule.trim(),
        academicYearId: Number(yearId),
        promotionId: Number(promotionId),
        siteId: Number(siteId),
      });
    });
  }

  private forgetPromotion(): void {
    this.values.update((values) => ({ ...values, promotionId: '' }));
  }
}

function textOf(id: number | undefined): string {
  return id === undefined ? '' : String(id);
}
