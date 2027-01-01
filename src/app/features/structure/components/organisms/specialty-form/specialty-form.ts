import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { SpecialtyValues } from '@core/school-structure/models/specialty';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';

const LONGEST_NAME = 70;
const LONGEST_ACRONYM = 10;

/** Une spécialité : son nom et son sigle. */
@Component({
  selector: 'app-specialty-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './specialty-form.html',
})
export class SpecialtyForm {
  /** `null` pour une création. */
  readonly initial = input<SpecialtyValues | null>(null);
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<SpecialtyValues>();
  readonly abandon = output();

  private readonly values = linkedSignal<SpecialtyValues>(() => ({
    name: this.initial()?.name ?? '',
    acronym: this.initial()?.acronym ?? '',
  }));
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.name, LONGEST_NAME);
    requiredText(path.acronym, LONGEST_ACRONYM);
  });

  protected readonly nameRefusal = computed(() => refusalFor(this.failure(), 'NAME_ALREADY_USED'));
  protected readonly acronymRefusal = computed(() =>
    refusalFor(this.failure(), 'ACRONYM_ALREADY_USED'),
  );
  protected readonly refusal = computed(() =>
    this.nameRefusal() || this.acronymRefusal() ? null : this.failure(),
  );

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { name, acronym } = this.values();
      this.save.emit({ name: name.trim(), acronym: acronym.trim() });
    });
  }
}
