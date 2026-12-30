import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { TermsValues, VacataireTerms } from '../../../models/contract';
import { Labelled } from '../../../models/labelled';
import { termsDraftOf, termsRules, termsValuesOf } from '../../../services/terms-rules';
import { TermsFields } from '../../molecules/terms-fields/terms-fields';

/** Changer ou compléter les conditions d'un vacataire. */
@Component({
  selector: 'app-terms-form',
  imports: [FormFooter, RuleNotice, TermsFields, TranslocoPipe],
  templateUrl: './terms-form.html',
})
export class TermsForm {
  readonly initial = input.required<VacataireTerms | null>();
  readonly categories = input.required<readonly Labelled[] | null>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<TermsValues>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => termsDraftOf(this.initial()));
  protected readonly fields = form(this.values, (path) => termsRules(path));

  /** Des heures sont déjà comptées à ce tarif (USR-08) : il faut renouveler le contrat. */
  protected readonly rateRefusal = computed(() =>
    refusalFor(this.failure(), 'CONTRACT_RATE_LOCKED'),
  );
  protected readonly refusal = computed(() => (this.rateRefusal() ? null : this.failure()));

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const terms = termsValuesOf(this.values());
      if (terms) {
        this.save.emit(terms);
      }
    });
  }
}
