import { booleanAttribute, Component, input, output, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { LONGEST_REASON } from '../../../services/activity-limits';

/** Dire pourquoi, avant d'annuler une séance ou de la déclarer non tenue (PRG-12, PRG-13). */
@Component({
  selector: 'app-reason-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './reason-form.html',
})
export class ReasonForm {
  /** Ce qui va se passer, déjà traduit. */
  readonly message = input.required<string>();
  readonly submitLabel = input.required<string>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<string>();
  readonly abandon = output();

  private readonly values = signal({ reason: '' });
  protected readonly fields = form(this.values, (path) =>
    requiredText(path.reason, LONGEST_REASON),
  );

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => this.save.emit(this.values().reason.trim()));
  }
}
