import { booleanAttribute, Component, input, output } from '@angular/core';
import { Button } from '../../atoms/button/button';

/** Le bas d'un formulaire : enregistrer ou annuler, et pourquoi c'est bloqué si ça l'est. */
@Component({
  selector: 'app-form-footer',
  imports: [Button],
  templateUrl: './form-footer.html',
  host: { class: 'mt-6 block' },
})
export class FormFooter {
  readonly submitLabel = input.required<string>();
  readonly cancelLabel = input.required<string>();
  readonly saving = input(false, { transform: booleanAttribute });
  /** Bloque l'envoi et dit pourquoi, par exemple hors ligne. */
  readonly blockedReason = input<string | null>(null);

  // « cancel » est déjà le nom d'un événement du navigateur.
  readonly abandon = output();
}
