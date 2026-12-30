import { booleanAttribute, Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { Labelled } from '../../../models/labelled';

/** Les diplômes d'une personne. Le serveur reçoit toujours la liste complète. */
@Component({
  selector: 'app-qualification-form',
  imports: [Checkbox, FormField, FormFooter, LabelledField, RuleNotice, TranslocoPipe],
  templateUrl: './qualification-form.html',
})
export class QualificationForm {
  readonly options = input.required<readonly Labelled[]>();
  readonly chosen = input.required<readonly Labelled[]>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<readonly number[]>();
  readonly abandon = output();

  private readonly values = linkedSignal(() =>
    this.options().map((option) => ({
      ...option,
      chosen: this.chosen().some((one) => one.id === option.id),
    })),
  );
  protected readonly fields = form(this.values);

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () =>
      this.save.emit(
        this.values()
          .filter((one) => one.chosen)
          .map((one) => one.id),
      ),
    );
  }
}
