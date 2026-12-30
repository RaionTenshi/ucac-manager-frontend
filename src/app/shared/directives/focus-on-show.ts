import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

/**
 * Place le focus sur un titre dès qu'il apparaît. Quand une étape en remplace une autre, le bouton
 * appuyé disparaît : sans ceci, le clavier et le lecteur d'écran repartiraient du début de la page.
 */
@Directive({
  selector: '[appFocusOnShow]',
  host: { tabindex: '-1', class: 'outline-none' },
})
export class FocusOnShow {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => element.focus());
  }
}
