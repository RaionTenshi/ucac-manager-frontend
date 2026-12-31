import { booleanAttribute, Component, computed, input, output, signal } from '@angular/core';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { calendarDayOf } from '@core/calendar/services/calendar-day';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { RolePeriodValues } from '../../../models/role-period';

export interface RoleChoice {
  readonly id: number;
  readonly name: string;
  readonly allRights: boolean;
  /** Faux si l'utilisateur n'a pas lui-même tous les droits de ce rôle (ACC-13). */
  readonly mayGive: boolean;
}

/** Donner un rôle : lequel, à partir de quel jour, et jusqu'à quand si on le sait (ACC-09). */
@Component({
  selector: 'app-give-role-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './give-role-form.html',
})
export class GiveRoleForm {
  /** `null` pendant le chargement. */
  readonly roles = input.required<readonly RoleChoice[] | null>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<RolePeriodValues>();
  readonly abandon = output();

  private readonly today = calendarDayOf(new Date());
  private readonly values = signal({ roleId: '', firstDay: this.today, lastDay: '' });
  /** L'Administrateur commence tout de suite et n'a pas de fin : l'école en a toujours besoin. */
  protected readonly withoutDates = computed(
    () => this.roles()?.find((one) => one.id === Number(this.values().roleId))?.allRights ?? false,
  );
  protected readonly someRefused = computed(() => this.roles()?.some((one) => !one.mayGive));
  protected readonly fields = form(this.values, (path) => {
    required(path.roleId);
    required(path.firstDay, { when: () => !this.withoutDates() });
    validate(path.lastDay, ({ value }) =>
      !this.withoutDates() && value() !== '' && value() < this.values().firstDay
        ? { kind: 'dateOrder' }
        : undefined,
    );
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { roleId, firstDay, lastDay } = this.values();
      const dated = !this.withoutDates();
      this.save.emit({
        roleId: Number(roleId),
        // Aujourd'hui veut dire maintenant : minuit serait déjà passé.
        firstDay: dated && firstDay !== this.today ? firstDay : null,
        lastDay: dated && lastDay !== '' ? lastDay : null,
      });
    });
  }
}
