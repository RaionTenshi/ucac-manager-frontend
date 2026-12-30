import { booleanAttribute, Component, computed, input, output, signal } from '@angular/core';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { addDays } from '@core/calendar/services/calendar-day';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { ReadinessChecklist } from '@shared/ui/molecules/readiness-checklist/readiness-checklist';
import { ReadinessItem } from '@shared/ui/molecules/readiness-checklist/readiness-item';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { Contract, TerminationValues } from '../../../models/contract';

const LONGEST_REASON = 500;

/** Terminer un contrat (USR-09) : le dernier jour, les séances qui bloquent, et le motif. */
@Component({
  selector: 'app-termination-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    ReadinessChecklist,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './termination-form.html',
})
export class TerminationForm {
  readonly contract = input.required<Contract>();
  /** Les séances après le dernier jour, déjà en phrases. `null` tant qu'on ne les connaît pas. */
  readonly sessions = input.required<readonly ReadinessItem[] | null>();
  readonly checking = input(false, { transform: booleanAttribute });
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);
  /** Pourquoi on ne peut pas continuer, déjà traduit. */
  readonly sessionsReason = input.required<string>();

  /** Le dernier jour choisi, ou `null` s'il n'est pas valable. */
  readonly chooseDate = output<string | null>();
  readonly save = output<TerminationValues>();
  readonly abandon = output();

  private readonly values = signal({ endDate: '', reason: '' });
  /** Finir plus tard que prévu n'est pas terminer : c'est renouveler. */
  protected readonly latestDay = computed(() => {
    const plannedEnd = this.contract().endDate;
    return plannedEnd === null ? null : addDays(plannedEnd, -1);
  });
  protected readonly fields = form(this.values, (path) => {
    required(path.endDate);
    validate(path.endDate, ({ value }) => {
      const latest = this.latestDay();
      if (value() === '') {
        return undefined;
      }
      if (value() < (this.contract().startDate ?? '')) {
        return { kind: 'dateOrder' };
      }
      return latest !== null && value() > latest ? { kind: 'beforePlannedEnd' } : undefined;
    });
    requiredText(path.reason, LONGEST_REASON);
  });

  protected readonly items = computed(() => this.sessions() ?? []);
  protected readonly blocked = computed(
    () => this.blockedReason() ?? (this.items().length > 0 ? this.sessionsReason() : null),
  );

  protected announceDate(): void {
    const field = this.fields.endDate();
    this.chooseDate.emit(field.valid() ? field.value() : null);
  }

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { endDate, reason } = this.values();
      this.save.emit({ endDate, reason: reason.trim() });
    });
  }
}
