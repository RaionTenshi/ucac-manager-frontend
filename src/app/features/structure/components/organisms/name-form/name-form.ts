import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';

/** Un formulaire qui n'a qu'un nom : département ou promotion. */
@Component({
  selector: 'app-name-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './name-form.html',
})
export class NameForm {
  /** Vide pour une création. */
  readonly initial = input('');
  readonly longest = input.required<number>();
  readonly hint = input<string | null>(null);
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<string>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => ({ name: this.initial() }));
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.name, () => this.longest());
  });

  protected readonly nameRefusal = computed(() => refusalFor(this.failure(), 'NAME_ALREADY_USED'));
  protected readonly refusal = computed(() => (this.nameRefusal() ? null : this.failure()));

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => this.save.emit(this.values().name.trim()));
  }
}
