import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { email, form, FormField, maxLength, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { addDays, calendarDayOf } from '@core/calendar/services/calendar-day';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchSelect } from '@shared/ui/organisms/search-select/search-select';
import { Labelled } from '../../../models/labelled';
import { PersonValues, Sex, SEXES } from '../../../models/person';
import { SEX_KEYS } from '../../../models/text-keys';

/** Les limites de l'API. */
const LONGEST_NAME = 200;
const LONGEST_BIRTH_PLACE = 100;
const LONGEST_EMAIL = 200;
const LONGEST_PHONE = 20;

/** Une identité où tout peut manquer : une ancienne fiche, ou une saisie commencée. */
export type KnownIdentity = {
  readonly [Field in keyof PersonValues]: PersonValues[Field] | null;
};

interface IdentityDraft {
  readonly lastName: string;
  readonly firstName: string;
  readonly sex: Sex | '';
  readonly birthDate: string;
  readonly birthPlace: string;
  readonly primaryEmail: string;
  readonly secondaryEmail: string;
  readonly phone1: string;
  readonly phone2: string;
  readonly nationalityIds: readonly number[];
}

/** L'identité d'une personne (USR-02). */
@Component({
  selector: 'app-identity-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SearchSelect,
    SelectInput,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './identity-form.html',
})
export class IdentityForm {
  /** `null` pour une nouvelle personne. */
  readonly initial = input<KnownIdentity | null>(null);
  /** `null` pendant leur chargement. */
  readonly nationalities = input.required<readonly Labelled[] | null>();
  /** Obligatoire pour un étudiant ou le personnel, pas pour un parent. */
  readonly birthDateRequired = input(false, { transform: booleanAttribute });
  readonly submitLabel = input.required<string>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<PersonValues>();
  readonly abandon = output();

  protected readonly sexes = SEXES;
  protected readonly sexKeys = SEX_KEYS;
  protected readonly yesterday = addDays(calendarDayOf(new Date()), -1);

  private readonly values = linkedSignal<IdentityDraft>(() => {
    const known = this.initial();
    return {
      lastName: known?.lastName ?? '',
      firstName: known?.firstName ?? '',
      sex: known?.sex ?? '',
      birthDate: known?.birthDate ?? '',
      birthPlace: known?.birthPlace ?? '',
      primaryEmail: known?.primaryEmail ?? '',
      secondaryEmail: known?.secondaryEmail ?? '',
      phone1: known?.phone1 ?? '',
      phone2: known?.phone2 ?? '',
      nationalityIds: known?.nationalityIds ?? [],
    };
  });
  /** Une date déjà connue peut être corrigée, pas effacée. */
  protected readonly birthDateNeeded = computed(
    () => this.birthDateRequired() || !!this.initial()?.birthDate,
  );
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.lastName, LONGEST_NAME);
    requiredText(path.firstName, LONGEST_NAME);
    required(path.sex);
    required(path.birthDate, { when: () => this.birthDateNeeded() });
    validate(path.birthDate, ({ value }) =>
      value() > this.yesterday ? { kind: 'past' } : undefined,
    );
    maxLength(path.birthPlace, LONGEST_BIRTH_PLACE);
    for (const address of [path.primaryEmail, path.secondaryEmail]) {
      email(address);
      maxLength(address, LONGEST_EMAIL);
    }
    maxLength(path.phone1, LONGEST_PHONE);
    maxLength(path.phone2, LONGEST_PHONE);
  });

  protected readonly birthDateRefusal = computed(() =>
    refusalFor(this.failure(), 'BIRTH_DATE_REQUIRED'),
  );
  protected readonly emailRefusal = computed(
    () =>
      refusalFor(this.failure(), 'ACCOUNT_EMAIL_PROTECTED') ??
      refusalFor(this.failure(), 'ACCOUNT_EMAIL_SHARED'),
  );
  protected readonly refusal = computed(() =>
    this.birthDateRefusal() || this.emailRefusal() ? null : this.failure(),
  );

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const draft = this.values();
      if (draft.sex === '') {
        return;
      }
      this.save.emit({
        lastName: draft.lastName.trim(),
        firstName: draft.firstName.trim(),
        sex: draft.sex,
        birthDate: textOrNull(draft.birthDate),
        birthPlace: textOrNull(draft.birthPlace),
        primaryEmail: textOrNull(draft.primaryEmail),
        secondaryEmail: textOrNull(draft.secondaryEmail),
        phone1: textOrNull(draft.phone1),
        phone2: textOrNull(draft.phone2),
        nationalityIds: draft.nationalityIds,
      });
    });
  }
}

/** Le serveur attend `null` pour un champ vide, pas un texte vide. */
function textOrNull(text: string): string | null {
  return text.trim() || null;
}
