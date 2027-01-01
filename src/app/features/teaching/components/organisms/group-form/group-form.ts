import {
  booleanAttribute,
  Component,
  input,
  linkedSignal,
  output,
  signal,
  OnInit,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ClassGroup, GroupValues } from '../../../models/class-group';
import { ProgrammeUnit } from '../../../models/programme-unit';
import { ModuleTitlePipe } from '../../../pipes/module-title-pipe';

const LONGEST_NAME = 50;

/** Nommer un groupe, et dire pour quelles UE il travaille (PRG-16). */
@Component({
  selector: 'app-group-form',
  imports: [
    Checkbox,
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    ModuleTitlePipe,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './group-form.html',
})
export class GroupForm implements OnInit {
  /** `null` pour un nouveau groupe. */
  readonly initial = input<ClassGroup | null>(null);
  /** Les UE au programme de la classe. */
  readonly units = input.required<readonly ProgrammeUnit[]>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<GroupValues>();
  readonly abandon = output();

  private readonly values = signal({ name: '' });
  protected readonly fields = form(this.values, (path) => requiredText(path.name, LONGEST_NAME));
  protected readonly unitIds = linkedSignal<readonly number[]>(
    () => this.initial()?.units.map((one) => one.id) ?? [],
  );

  ngOnInit(): void {
    this.values.set({ name: this.initial()?.name ?? '' });
  }

  protected toggleUnit(id: number): void {
    this.unitIds.update((ids) =>
      ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id],
    );
  }

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () =>
      this.save.emit({ name: this.values().name.trim(), unitIds: this.unitIds() }),
    );
  }
}
