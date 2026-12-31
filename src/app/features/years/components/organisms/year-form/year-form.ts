import { booleanAttribute, Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { YearDates } from '../../../models/transition';
import { overlappingYear } from '../../../services/year-rules';

/** Les deux dates d'une année : pour la créer, ou corriger une erreur (YEA-01). */
@Component({
  selector: 'app-year-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './year-form.html',
})
export class YearForm {
  readonly initial = input.required<YearDates>();
  /** Les autres années : aucune ne peut partager un jour avec celle-ci. */
  readonly others = input.required<readonly AcademicYear[]>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<YearDates>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => ({ ...this.initial() }));
  protected readonly fields = form(this.values, (path) => {
    required(path.startDate);
    required(path.endDate);
    validate(path.endDate, ({ value, valueOf }) => {
      const dates = { startDate: valueOf(path.startDate), endDate: value() };
      if (!dates.startDate || !dates.endDate) {
        return undefined;
      }
      if (dates.endDate <= dates.startDate) {
        return { kind: 'endAfterStart' };
      }
      const other = overlappingYear(dates, this.others());
      return other ? { kind: 'yearOverlap', year: other.name } : undefined;
    });
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => this.save.emit(this.values()));
  }
}
