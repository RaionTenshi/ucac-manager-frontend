import { booleanAttribute, Component, input, output, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit, validate } from '@angular/forms/signals';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '../../atoms/text-input/text-input';
import { FormField as LabelledField } from '../../molecules/form-field/form-field';
import { FormFooter } from '../../molecules/form-footer/form-footer';
import { RuleNotice } from '../../molecules/rule-notice/rule-notice';

/** Dire pourquoi, avant une action qui demande un motif. Les textes arrivent déjà traduits. */
@Component({
  selector: 'app-reason-form',
  imports: [FieldErrorPipe, FormField, FormFooter, LabelledField, RuleNotice, TextInput],
  templateUrl: './reason-form.html',
})
export class ReasonForm {
  /** Ce qui va se passer. */
  readonly message = input.required<string>();
  readonly reasonLabel = input.required<string>();
  readonly reasonHint = input<string | null>(null);
  readonly longest = input.required<number>();
  readonly submitLabel = input.required<string>();
  readonly cancelLabel = input.required<string>();
  /** Pourquoi le serveur a refusé. */
  readonly refusal = input<string | null>(null);
  readonly saving = input(false, { transform: booleanAttribute });
  readonly blockedReason = input<string | null>(null);

  readonly save = output<string>();
  readonly abandon = output();

  private readonly values = signal({ reason: '' });
  protected readonly fields = form(this.values, (path) => {
    required(path.reason);
    validate(path.reason, ({ value }) =>
      value() !== '' && value().trim() === '' ? { kind: 'blank' } : undefined,
    );
    maxLength(path.reason, () => this.longest());
  });

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    const valid = await submit(this.fields, () => {
      this.save.emit(this.values().reason.trim());
      return Promise.resolve(undefined);
    });
    if (!valid) {
      this.fields.reason().focusBoundControl();
    }
  }
}
