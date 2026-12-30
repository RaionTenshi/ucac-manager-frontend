import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { disabled, form, FormField, max, min, required, validate } from '@angular/forms/signals';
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
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { SchoolClassValues } from '@core/school-structure/models/school-class';

const LONGEST_NAME = 50;
const HIGHEST_LEVEL = 32_767;

interface ClassFormValues {
  readonly name: string;
  readonly level: number | null;
  /** Une liste de choix ne donne que du texte. */
  readonly cycle: '1' | '2';
  readonly hasSpecialties: boolean;
}

/** Une classe. Son niveau ne change plus après la création. */
@Component({
  selector: 'app-class-form',
  imports: [
    Checkbox,
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './class-form.html',
})
export class ClassForm {
  /** `null` pour une création. */
  readonly initial = input<SchoolClassValues | null>(null);
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<SchoolClassValues>();
  readonly abandon = output();

  private readonly values = linkedSignal<ClassFormValues>(() => {
    const initial = this.initial();
    return {
      name: initial?.name ?? '',
      level: initial?.level ?? null,
      cycle: initial?.cycle === 2 ? '2' : '1',
      hasSpecialties: initial?.hasSpecialties ?? false,
    };
  });
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.name, LONGEST_NAME);
    required(path.level);
    min(path.level, 0);
    max(path.level, HIGHEST_LEVEL);
    validate(path.level, ({ value }) =>
      value() === null || Number.isInteger(value()) ? undefined : { kind: 'integer' },
    );
    disabled(path.level, () => this.initial() !== null);
  });

  protected readonly nameRefusal = computed(() => refusalFor(this.failure(), 'NAME_ALREADY_USED'));
  protected readonly levelRefusal = computed(() =>
    refusalFor(this.failure(), 'LEVEL_ALREADY_USED'),
  );
  protected readonly refusal = computed(() =>
    this.nameRefusal() || this.levelRefusal() ? null : this.failure(),
  );

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { name, level, cycle, hasSpecialties } = this.values();
      if (level !== null) {
        this.save.emit({ name: name.trim(), level, cycle: Number(cycle), hasSpecialties });
      }
    });
  }
}
