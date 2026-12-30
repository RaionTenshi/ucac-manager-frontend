import { booleanAttribute, Component, computed, input } from '@angular/core';
import { BUTTON_CLASSES, BUTTON_VARIANT_CLASSES, ButtonVariant } from './button.variants';

/** `type="button"` par défaut : sans cela, tout bouton d'un formulaire l'enverrait. */
@Component({
  selector: 'button[appButton]',
  templateUrl: './button.html',
  host: {
    type: 'button',
    class: BUTTON_CLASSES,
    '[class]': 'variantClasses()',
    '[disabled]': 'disabled() || loading()',
    '[attr.aria-busy]': 'loading()',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly variantClasses = computed(() => BUTTON_VARIANT_CLASSES[this.variant()]);
}
