import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { chosenItems } from '@core/forms/services/list-rules';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { ChangeComparison } from '@shared/ui/molecules/change-comparison/change-comparison';
import { compareLists } from '@shared/ui/molecules/change-comparison/compared-items';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchOption } from '@shared/ui/organisms/search-select/search-options';
import { SearchSelect } from '@shared/ui/organisms/search-select/search-select';
import { TeachingUnit } from '../../../models/teaching-unit';
import { MOST_MODULES } from '../../../services/catalogue-limits';

/** La prochaine version d'une UE : une autre liste de modules, sous le même numéro (PRG-02). */
@Component({
  selector: 'app-version-form',
  imports: [
    ChangeComparison,
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SearchSelect,
    TranslocoPipe,
  ],
  templateUrl: './version-form.html',
})
export class VersionForm {
  readonly unit = input.required<TeachingUnit>();
  /** `null` pendant leur chargement. */
  readonly modules = input.required<readonly SearchOption[] | null>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  /** Les numéros des modules de la nouvelle version. */
  readonly save = output<readonly number[]>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => ({
    moduleIds: this.unit().modules.map((one) => one.id) as readonly number[],
  }));
  protected readonly fields = form(this.values, (path) =>
    chosenItems(path.moduleIds, MOST_MODULES),
  );
  /** `null` tant que rien ne change : il n'y a alors rien à comparer, ni à enregistrer. */
  protected readonly changes = computed(() => {
    const options = this.modules();
    if (!options) {
      return null;
    }
    const named = (ids: readonly number[]) => options.filter((one) => ids.includes(one.id));
    const lists = compareLists(
      named(this.unit().modules.map((one) => one.id)),
      named(this.values().moduleIds),
    );
    return [...lists.before, ...lists.after].some((one) => one.changed) ? lists : null;
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => this.save.emit(this.values().moduleIds));
  }
}
