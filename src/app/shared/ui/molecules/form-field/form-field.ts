import { booleanAttribute, Component, computed, input } from '@angular/core';
import { FIELD_CONTEXT, FieldContext } from '../../atoms/field-control/field-context';
import { Icon } from '../../atoms/icon/icon';

export type FormFieldLayout = 'stacked' | 'inline';

let lastFieldNumber = 0;

/** Le nom, l'aide et l'erreur autour d'une zone de saisie. Les textes arrivent déjà traduits. */
@Component({
  selector: 'app-form-field',
  imports: [Icon],
  templateUrl: './form-field.html',
  host: { class: 'block' },
  providers: [{ provide: FIELD_CONTEXT, useExisting: FormField }],
})
export class FormField implements FieldContext {
  readonly label = input.required<string>();
  readonly hint = input<string | null>(null);
  /** L'erreur à montrer maintenant, ou `null`. Le formulaire décide du bon moment. */
  readonly error = input<string | null>(null);
  readonly required = input(false, { transform: booleanAttribute });
  /** `inline` : la case à cocher à gauche, son nom à droite. */
  readonly layout = input<FormFieldLayout>('stacked');

  readonly controlId = `field-${++lastFieldNumber}`;
  readonly invalid = computed(() => !!this.error());
  readonly describedBy = computed(() => {
    const ids = [this.error() ? this.errorId : null, this.hint() ? this.hintId : null];
    return ids.filter((id) => id !== null).join(' ') || null;
  });

  protected readonly hintId = `${this.controlId}-hint`;
  protected readonly errorId = `${this.controlId}-error`;
}
