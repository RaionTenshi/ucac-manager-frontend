import { booleanAttribute, Component, input, output, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';

const LONGEST_MATRICULE = 50;

/** Ajouter le matricule qui manque, directement dans la liste. */
@Component({
  selector: 'app-matricule-form',
  imports: [Button, FieldErrorPipe, FormField, LabelledField, TextInput, TranslocoPipe],
  templateUrl: './matricule-form.html',
  host: { class: 'block' },
})
export class MatriculeForm {
  readonly saving = input(false, { transform: booleanAttribute });
  readonly blocked = input(false, { transform: booleanAttribute });
  /** Le refus du serveur, par exemple « déjà utilisé ». */
  readonly refusal = input<string | null>(null);

  readonly save = output<string>();

  private readonly values = signal({ matricule: '' });
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.matricule, LONGEST_MATRICULE);
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => this.save.emit(this.values().matricule.trim()));
  }
}
