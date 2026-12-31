import { booleanAttribute, Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { Absence } from '../../../services/path-rules';
import { AbsenceValues } from '../../../services/student-change-api';

/** La limite du journal, qui garde aussi le motif. */
const LONGEST_REASON = 200;

/** Noter un départ ou un retour : le jour et le motif (YEA-11, YEA-12). */
@Component({
  selector: 'app-absence-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    LocalDatePipe,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './absence-form.html',
})
export class AbsenceForm {
  /** Clés des textes qui changent entre un départ et un retour. */
  readonly dateLabel = input.required<string>();
  readonly help = input.required<string>();
  /** Le premier et le dernier jour possibles. */
  readonly limits = input.required<Absence>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<AbsenceValues>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => ({ date: this.limits().end, reason: '' }));
  protected readonly fields = form(this.values, (path) => {
    required(path.date);
    validate(path.date, ({ value }) => {
      const { start, end } = this.limits();
      return value() && (value() < start || value() > end) ? { kind: 'outsideDates' } : undefined;
    });
    requiredText(path.reason, LONGEST_REASON);
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { date, reason } = this.values();
      this.save.emit({ date, reason: reason.trim() });
    });
  }
}
