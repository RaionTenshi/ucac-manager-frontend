import { booleanAttribute, Component, input, linkedSignal, output } from '@angular/core';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { PlacementObstacle } from '../../../services/placement-rules';

/** Une classe de la liste. `obstacle` dit pourquoi on ne peut pas la choisir. */
export interface ClassOption {
  readonly id: number;
  readonly name: string;
  readonly obstacle: PlacementObstacle | null;
  readonly occupant: string;
}

export interface PlacementValues {
  readonly yearId: number;
  readonly classId: number;
}

/** Placer une promotion dans une classe, pour une année. */
@Component({
  selector: 'app-placement-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TranslocoPipe,
  ],
  templateUrl: './placement-form.html',
})
export class PlacementForm {
  /** Les années où l'on peut encore placer : prévues ou ouverte (GEN-06). */
  readonly years = input.required<readonly AcademicYear[]>();
  readonly initialYearId = input.required<number>();
  /** Vrai pour corriger un placement : son année ne change pas. */
  readonly yearLocked = input(false, { transform: booleanAttribute });
  /** `null` pendant leur chargement. */
  readonly options = input.required<readonly ClassOption[] | null>();
  /** Vrai si une autre année décide déjà de la classe. */
  readonly levelImposed = input(false, { transform: booleanAttribute });
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly chooseYear = output<number>();
  readonly save = output<PlacementValues>();
  readonly abandon = output();

  // Une liste de choix ne donne que du texte.
  private readonly values = linkedSignal(() => ({
    yearId: String(this.initialYearId()),
    classId: '',
  }));
  protected readonly fields = form(this.values, (path) => {
    disabled(path.yearId, () => this.yearLocked());
    required(path.classId);
  });

  /** Les classes possibles dépendent de l'année : on oublie celle déjà choisie. */
  protected changeYear(): void {
    this.values.update((values) => ({ ...values, classId: '' }));
    this.chooseYear.emit(Number(this.values().yearId));
  }

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { yearId, classId } = this.values();
      this.save.emit({ yearId: Number(yearId), classId: Number(classId) });
    });
  }
}
