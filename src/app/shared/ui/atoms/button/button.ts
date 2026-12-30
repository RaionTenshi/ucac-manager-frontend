import { booleanAttribute, Component, computed, input } from '@angular/core';
import { BUTTON_VARIANT_CLASSES, ButtonVariant } from './button.variants';

/** `type="button"` par défaut : sans cela, tout bouton d'un formulaire l'enverrait. */
@Component({
  selector: 'button[appButton]',
  templateUrl: './button.html',
  host: {
    type: 'button',
    class:
      'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control px-4 font-regular font-semibold transition-shadow hover:shadow-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none motion-reduce:transition-none',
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
