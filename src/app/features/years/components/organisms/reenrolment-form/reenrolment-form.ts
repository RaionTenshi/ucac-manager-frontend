import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { PromotionChoice } from '@core/enrolment/services/enrolment-choices';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { Site } from '@core/school-structure/models/site';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ReenrolmentValues } from '../../../services/student-change-api';

/** Un étudiant parti revient, avec la même fiche : l'année, la promotion et le site (YEA-12). */
@Component({
  selector: 'app-reenrolment-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TranslocoPipe,
  ],
  templateUrl: './reenrolment-form.html',
})
export class ReenrolmentForm {
  /** Celle qu'on propose vient d'abord. */
  readonly years = input.required<readonly AcademicYear[]>();
  /** Seulement celles qui ont une classe cette année-là. `null` pendant leur chargement. */
  readonly promotions = input.required<readonly PromotionChoice[] | null>();
  /** `null` pendant leur chargement. */
  readonly sites = input.required<readonly Site[] | null>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly chooseYear = output<number>();
  readonly save = output<ReenrolmentValues>();
  readonly abandon = output();

  /** Un signal à part : relire les mêmes années ne vide pas le formulaire. */
  private readonly firstYearId = computed(() => String(this.years()[0]?.id ?? ''));
  // Une liste de choix ne donne que du texte.
  private readonly values = linkedSignal(() => ({
    yearId: this.firstYearId(),
    promotionId: '',
    siteId: '',
  }));
  protected readonly fields = form(this.values, (path) => {
    required(path.yearId);
    required(path.promotionId);
    required(path.siteId);
  });

  /** Les promotions possibles dépendent de l'année : on oublie celle déjà choisie. */
  protected changeYear(): void {
    this.values.update((values) => ({ ...values, promotionId: '' }));
    this.chooseYear.emit(Number(this.values().yearId));
  }

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { yearId, promotionId, siteId } = this.values();
      this.save.emit({
        academicYearId: Number(yearId),
        promotionId: Number(promotionId),
        siteId: Number(siteId),
      });
    });
  }
}
