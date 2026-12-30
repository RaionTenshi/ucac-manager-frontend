import { booleanAttribute, Component, input, output, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { FamilyLink } from '../../../models/family';
import { FullNamePipe } from '../../../pipes/full-name-pipe';

/** Retirer un parent. Si c'est le contact principal, il faut dire qui prend sa place. */
@Component({
  selector: 'app-end-parent-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    FullNamePipe,
    LabelledField,
    RuleNotice,
    SelectInput,
    TranslocoPipe,
  ],
  templateUrl: './end-parent-form.html',
})
export class EndParentForm {
  readonly name = input.required<string>();
  /** Vide si personne n'a besoin d'être remplacé. */
  readonly replacements = input.required<readonly FamilyLink[]>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  /** Le numéro du nouveau contact principal, ou `null`. */
  readonly save = output<number | null>();
  readonly abandon = output();

  private readonly values = signal({ contactId: '' });
  protected readonly fields = form(this.values, (path) => {
    required(path.contactId, { when: () => this.replacements().length > 0 });
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { contactId } = this.values();
      this.save.emit(contactId === '' ? null : Number(contactId));
    });
  }
}
