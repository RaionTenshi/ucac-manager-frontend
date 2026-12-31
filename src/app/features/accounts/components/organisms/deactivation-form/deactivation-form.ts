import { booleanAttribute, Component, input, output, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';

const LONGEST_REASON = 200;

/** Fermer l'accès d'un compte (ACC-17) : ce qui va se passer, et le motif obligatoire. */
@Component({
  selector: 'app-deactivation-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    Icon,
    LabelledField,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './deactivation-form.html',
})
export class DeactivationForm {
  readonly name = input.required<string>();
  /** Son propre compte : on ne pourra pas revenir seul. */
  readonly own = input(false, { transform: booleanAttribute });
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
