import { booleanAttribute, Component, input, linkedSignal, output } from '@angular/core';
import { applyEach, form, FormField, maxLength } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { Expertise, ExpertiseValues } from '../../../models/expertise';
import { Labelled } from '../../../models/labelled';

const LONGEST_DETAIL = 255;

/** Les domaines d'expertise, chacun avec une précision libre. La liste complète est envoyée. */
@Component({
  selector: 'app-expertise-form',
  imports: [
    Checkbox,
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './expertise-form.html',
})
export class ExpertiseForm {
  readonly options = input.required<readonly Labelled[]>();
  readonly chosen = input.required<readonly Expertise[]>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<readonly ExpertiseValues[]>();
  readonly abandon = output();

  private readonly values = linkedSignal(() =>
    this.options().map((option) => {
      const known = this.chosen().find((one) => one.id === option.id);
      return { ...option, chosen: known !== undefined, detail: known?.detail ?? '' };
    }),
  );
  protected readonly fields = form(this.values, (path) => {
    applyEach(path, (area) => maxLength(area.detail, LONGEST_DETAIL));
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () =>
      this.save.emit(
        this.values()
          .filter((one) => one.chosen)
          .map((one) => ({ id: one.id, detail: one.detail.trim() || null })),
      ),
    );
  }
}
