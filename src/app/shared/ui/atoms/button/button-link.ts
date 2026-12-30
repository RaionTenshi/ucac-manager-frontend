import { computed, Directive, input } from '@angular/core';
import { BUTTON_CLASSES, BUTTON_VARIANT_CLASSES, ButtonVariant } from './button.variants';

/** Un lien vers une page importante, avec l'aspect d'un bouton. Il reste un vrai lien. */
@Directive({
  selector: 'a[appButtonLink]',
  host: { class: BUTTON_CLASSES, '[class]': 'variantClasses()' },
})
export class ButtonLink {
  readonly variant = input<ButtonVariant>('primary');

  protected readonly variantClasses = computed(() => BUTTON_VARIANT_CLASSES[this.variant()]);
}
