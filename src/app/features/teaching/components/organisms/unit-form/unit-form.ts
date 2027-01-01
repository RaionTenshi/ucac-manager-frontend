import { booleanAttribute, Component, input, linkedSignal, output } from '@angular/core';
import { applyWhen, form, FormField, maxLength } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { chosenItems } from '@core/forms/services/list-rules';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchOption } from '@shared/ui/organisms/search-select/search-options';
import { SearchSelect } from '@shared/ui/organisms/search-select/search-select';
import { TeachingUnit, TeachingUnitDetails } from '../../../models/teaching-unit';
import { MOST_MODULES } from '../../../services/catalogue-limits';

/** La limite de l'API pour chaque texte. */
const LONGEST_TEXT = 50;

export interface UnitFormValues {
  readonly details: TeachingUnitDetails;
  readonly moduleIds: readonly number[];
}

/** Une UE. Ses modules se choisissent à la création ; ensuite, il faut une nouvelle version. */
@Component({
  selector: 'app-unit-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SearchSelect,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './unit-form.html',
})
export class UnitForm {
  /** `null` pour une création. */
  readonly initial = input<TeachingUnit | null>(null);
  /** `null` pendant leur chargement. */
  readonly modules = input<readonly SearchOption[] | null>(null);
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<UnitFormValues>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => ({
    number: this.initial()?.number ?? '',
    code: this.initial()?.code ?? '',
    prerequisite: this.initial()?.prerequisite ?? '',
    moduleIds: [] as readonly number[],
  }));
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.number, LONGEST_TEXT);
    maxLength(path.code, LONGEST_TEXT);
    maxLength(path.prerequisite, LONGEST_TEXT);
    applyWhen(
      path,
      () => this.initial() === null,
      (created) => chosenItems(created.moduleIds, MOST_MODULES),
    );
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { number, code, prerequisite, moduleIds } = this.values();
      this.save.emit({
        details: {
          number: number.trim(),
          code: code.trim() || null,
          prerequisite: prerequisite.trim() || null,
        },
        moduleIds,
      });
    });
  }
}
