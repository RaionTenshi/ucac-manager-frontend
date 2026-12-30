import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { CONTRACT_TYPES, ContractType, ContractValues } from '../../../models/contract';
import { Labelled } from '../../../models/labelled';
import { CONTRACT_TYPE_KEYS } from '../../../models/text-keys';
import { ContractDraft } from '../../../services/contract-rules';
import { TermsDraft, termsDraftOf, termsRules, termsValuesOf } from '../../../services/terms-rules';
import { TermsFields } from '../../molecules/terms-fields/terms-fields';

interface ContractFormValues {
  readonly type: ContractType;
  readonly startDate: string;
  readonly endDate: string;
  readonly terms: TermsDraft;
}

/** Un nouveau contrat. Son type décide des champs : un permanent n'a ni fin ni conditions (USR-06). */
@Component({
  selector: 'app-contract-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TermsFields,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './contract-form.html',
})
export class ContractForm {
  /** Ce qu'on reprend de l'ancien contrat pour un renouvellement. */
  readonly initial = input<ContractDraft | null>(null);
  /** Une saisie déjà faite, pour la retrouver en revenant en arrière. */
  readonly saved = input<ContractValues | null>(null);
  readonly categories = input.required<readonly Labelled[] | null>();
  readonly submitLabel = input.required<string>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<ContractValues>();
  readonly abandon = output();

  protected readonly types = CONTRACT_TYPES;
  protected readonly typeKeys = CONTRACT_TYPE_KEYS;

  private readonly values = linkedSignal<ContractFormValues>(() => {
    const saved = this.saved();
    const initial = this.initial();
    return {
      type: saved?.type ?? initial?.type ?? 'VACATAIRE',
      startDate: saved?.startDate ?? initial?.startDate ?? '',
      endDate: saved?.endDate ?? '',
      terms: termsDraftOf(saved?.vacataireTerms ?? initial),
    };
  });
  protected readonly vacataire = computed(() => this.values().type === 'VACATAIRE');
  protected readonly fields = form(this.values, (path) => {
    required(path.startDate);
    required(path.endDate, { when: () => this.vacataire() });
    validate(path.endDate, ({ value, valueOf }) =>
      this.vacataire() && value() !== '' && value() < valueOf(path.startDate)
        ? { kind: 'dateOrder' }
        : undefined,
    );
    termsRules(path.terms, () => this.vacataire());
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { type, startDate, endDate, terms } = this.values();
      // Le serveur refuse une fin ou des conditions pour un permanent : on ne les envoie pas.
      this.save.emit(
        type === 'PERMANENT'
          ? { type, startDate, endDate: null, vacataireTerms: null }
          : { type, startDate, endDate, vacataireTerms: termsValuesOf(terms) },
      );
    });
  }
}
