import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ParentKind, ParentLinkValues } from '../../../models/family';
import { PARENT_KIND_KEYS } from '../../../models/text-keys';

/** Ce qu'un parent est pour l'étudiant, et s'il est la personne à appeler en premier (USR-12). */
@Component({
  selector: 'app-parent-form',
  imports: [
    Checkbox,
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TranslocoPipe,
  ],
  templateUrl: './parent-form.html',
})
export class ParentForm {
  /** Le nom du parent. */
  readonly name = input.required<string>();
  /** `null` pour un nouveau lien. */
  readonly initial = input<ParentLinkValues | null>(null);
  /** Les places encore libres : un seul père, une seule mère. */
  readonly kinds = input.required<readonly ParentKind[]>();
  /** Le contact principal est imposé : `true`, `false`, ou `null` si l'on peut choisir. */
  readonly mainContactImposed = input.required<boolean | null>();
  readonly mainContactHint = input<string | null>(null);
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<ParentLinkValues>();
  readonly abandon = output();

  protected readonly kindKeys = PARENT_KIND_KEYS;

  private readonly values = linkedSignal<{ kind: ParentKind | ''; mainContact: boolean }>(() => ({
    kind: this.initial()?.kind ?? '',
    mainContact: this.mainContactImposed() ?? this.initial()?.mainContact ?? false,
  }));
  protected readonly fields = form(this.values, (path) => {
    required(path.kind);
    disabled(path.mainContact, () => this.mainContactImposed() !== null);
  });

  protected readonly kindRefusal = computed(() =>
    refusalFor(this.failure(), 'PARENT_KIND_ALREADY_USED'),
  );
  protected readonly refusal = computed(() => (this.kindRefusal() ? null : this.failure()));

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { kind, mainContact } = this.values();
      if (kind !== '') {
        this.save.emit({ kind, mainContact });
      }
    });
  }
}
