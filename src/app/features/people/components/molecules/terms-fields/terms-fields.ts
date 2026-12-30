import { Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { Labelled } from '../../../models/labelled';
import { TermsDraft } from '../../../services/terms-rules';

/** Les trois conditions d'un vacataire. Un morceau de formulaire : le parent garde les valeurs. */
@Component({
  selector: 'app-terms-fields',
  imports: [FieldErrorPipe, FormField, LabelledField, SelectInput, TextInput, TranslocoPipe],
  templateUrl: './terms-fields.html',
  host: { class: 'flex flex-col gap-4' },
})
export class TermsFields {
  readonly fields = input.required<FieldTree<TermsDraft>>();
  /** `null` pendant leur chargement. */
  readonly categories = input.required<readonly Labelled[] | null>();
  /** Le message du serveur, s'il refuse le tarif. */
  readonly rateRefusal = input<string | null>(null);
}
