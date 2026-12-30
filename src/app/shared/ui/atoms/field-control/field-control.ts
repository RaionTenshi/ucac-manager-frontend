import { Directive, inject } from '@angular/core';
import { FIELD_CONTEXT } from './field-context';

/**
 * Relie une zone de saisie à son nom, son aide et son erreur, pour qu'un lecteur d'écran les lise
 * ensemble. Les trois zones de saisie de l'app l'utilisent : ne pas l'écrire à la main.
 */
@Directive({
  host: {
    '[attr.id]': 'context?.controlId',
    '[attr.aria-describedby]': 'context?.describedBy()',
    '[attr.aria-invalid]': 'context?.invalid() || null',
  },
})
export class FieldControl {
  protected readonly context = inject(FIELD_CONTEXT, { optional: true });
}
