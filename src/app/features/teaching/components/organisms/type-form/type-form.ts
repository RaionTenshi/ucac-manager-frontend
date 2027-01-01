import { PRESENCE_MODES } from '@core/sessions/models/presence-mode';
import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { disabled, form, FormField } from '@angular/forms/signals';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ActivityBehaviour, ActivityType, ActivityTypeValues } from '../../../models/activity-type';
import { PRESENCE_LOOKS } from '../../../services/type-needs';

const LONGEST_NAME = 50;

const NEW_BEHAVIOUR: ActivityBehaviour = {
  withModule: false,
  inGroups: false,
  withCompany: false,
  withCost: false,
  grantedBudgetRequired: false,
  presenceMode: 'TEACHER',
};

type TypeFields = ActivityBehaviour & { readonly name: string };

/** Un type d'activité : son nom, et ce qu'il demande (PRG-05). */
@Component({
  selector: 'app-type-form',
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
  templateUrl: './type-form.html',
})
export class TypeForm {
  /** `null` pour une création. */
  readonly initial = input<ActivityType | null>(null);
  /** Une activité l'utilise déjà : seul le nom se change. */
  readonly locked = input(false, { transform: booleanAttribute });
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<ActivityTypeValues>();
  readonly abandon = output();

  private readonly values = linkedSignal<
    { readonly initial: ActivityType | null; readonly locked: boolean },
    TypeFields
  >({
    source: () => ({ initial: this.initial(), locked: this.locked() }),
    computation: ({ initial }, previous) => ({
      // Verrouillé après un refus : le nom tapé reste, mais les cases redeviennent ce qu'elles
      // étaient, pour ne pas montrer un changement qui ne sera pas enregistré.
      name:
        previous && previous.source.initial === initial
          ? previous.value.name
          : (initial?.name ?? ''),
      ...(initial?.behaviour ?? NEW_BEHAVIOUR),
    }),
  });
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.name, LONGEST_NAME);
    const isLocked = () => this.locked();
    disabled(path.withModule, isLocked);
    disabled(path.inGroups, isLocked);
    disabled(path.withCompany, isLocked);
    disabled(path.withCost, isLocked);
    disabled(path.presenceMode, isLocked);
    // Un budget n'a de sens que pour ce qui coûte.
    disabled(path.grantedBudgetRequired, ({ valueOf }) => isLocked() || !valueOf(path.withCost));
  });
  protected readonly presenceModes = PRESENCE_MODES.map((mode) => ({
    mode,
    key: PRESENCE_LOOKS[mode].key,
  }));

  protected readonly nameRefusal = computed(
    () =>
      refusalFor(this.failure(), 'NAME_ALREADY_USED') ??
      refusalFor(this.failure(), 'ACTIVITY_TYPE_NAME_INVALID'),
  );
  protected readonly refusal = computed(() => (this.nameRefusal() ? null : this.failure()));

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { name, ...chosen } = this.values();
      const grantedBudgetRequired = chosen.withCost && chosen.grantedBudgetRequired;
      this.save.emit({ name: name.trim(), behaviour: { ...chosen, grantedBudgetRequired } });
    });
  }
}
