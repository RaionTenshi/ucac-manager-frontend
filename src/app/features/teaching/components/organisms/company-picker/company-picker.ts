import { booleanAttribute, Component, computed, input, output, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { Named } from '../../../models/activity';
import { CompanyValues } from '../../../models/company';

const LONGEST_COMPANY = 200;
const LONGEST_CITY = 100;

/** Choisir les entreprises à visiter, ou en ajouter une qui manque. */
@Component({
  selector: 'app-company-picker',
  imports: [
    Button,
    Checkbox,
    FieldErrorPipe,
    FormField,
    Icon,
    LabelledField,
    RuleNotice,
    SearchBox,
    SelectInput,
    Skeleton,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './company-picker.html',
  host: { class: 'block' },
})
export class CompanyPicker {
  readonly chosen = input.required<readonly Named[]>();
  /** Ce que la recherche a trouvé. `null` pendant la lecture. */
  readonly found = input.required<readonly Named[] | null>();
  readonly query = input.required<string>();
  readonly sectors = input.required<readonly Named[] | null>();
  readonly adding = input(false, { transform: booleanAttribute });
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly find = output<string>();
  readonly pick = output<Named>();
  readonly startAdding = output();
  readonly stopAdding = output();
  readonly add = output<CompanyValues>();

  /** Une entreprise choisie reste visible, même si la recherche ne la trouve plus. */
  protected readonly shown = computed(() => {
    const chosen = this.chosen();
    const others = (this.found() ?? []).filter((one) => !chosen.some(({ id }) => id === one.id));
    return [...chosen, ...others];
  });

  private readonly values = signal({ name: '', city: '', sectorId: '' });
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.name, LONGEST_COMPANY);
    requiredText(path.city, LONGEST_CITY);
    required(path.sectorId);
  });

  protected isChosen(company: Named): boolean {
    return this.chosen().some((one) => one.id === company.id);
  }

  protected send(): void {
    void sendForm(this.fields, () => {
      const { name, city, sectorId } = this.values();
      this.add.emit({ name: name.trim(), city: city.trim(), sectorId: Number(sectorId) });
    });
  }
}
