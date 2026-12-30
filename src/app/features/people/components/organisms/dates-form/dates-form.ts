import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { disabled, form, FormField, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { Contract, ContractDates } from '../../../models/contract';

/** Compléter les dates d'un ancien contrat. Une date déjà connue ne change plus. */
@Component({
  selector: 'app-dates-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './dates-form.html',
})
export class DatesForm {
  readonly contract = input.required<Contract>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<ContractDates>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => ({
    startDate: this.contract().startDate ?? '',
    endDate: this.contract().endDate ?? '',
  }));
  protected readonly vacataire = computed(() => this.contract().type === 'VACATAIRE');
  protected readonly fields = form(this.values, (path) => {
    disabled(path.startDate, () => this.contract().startDate !== null);
    disabled(path.endDate, () => this.contract().endDate !== null);
    required(path.startDate);
    required(path.endDate, { when: () => this.vacataire() });
    validate(path.startDate, ({ value, valueOf }) => {
      const end = valueOf(path.endDate);
      return end !== '' && value() > end ? { kind: 'dateOrder' } : undefined;
    });
    validate(path.endDate, ({ value, valueOf }) =>
      value() !== '' && value() < valueOf(path.startDate) ? { kind: 'dateOrder' } : undefined,
    );
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { startDate, endDate } = this.values();
      this.save.emit({ startDate, endDate: endDate || null });
    });
  }
}
