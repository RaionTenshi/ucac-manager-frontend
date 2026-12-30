import {
  afterNextRender,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  output,
} from '@angular/core';

/**
 * Ouvre un `<dialog>` par-dessus la page dès qu'il est affiché. Le navigateur garde alors le clavier
 * dedans. À la fin, le clavier revient là où il était. C'est le parent qui retire la fenêtre.
 */
@Directive({
  selector: 'dialog[appModalDialog]',
  host: {
    '(cancel)': 'askToClose($event)',
    '(close)': 'reopen($event)',
    '(click)': 'askFromOutside($event)',
  },
})
export class ModalDialog {
  private readonly dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);

  /** L'utilisateur veut fermer : touche Échap, retour du téléphone ou appui à côté. */
  readonly dismiss = output();

  constructor() {
    let opener: Element | null = null;
    afterNextRender(() => {
      opener = this.document.activeElement;
      this.dialog.showModal();
    });
    inject(DestroyRef).onDestroy(() => queueMicrotask(() => this.giveFocusBack(opener)));
  }

  protected askToClose(event: Event): void {
    if (event.target === this.dialog) {
      event.preventDefault();
      this.dismiss.emit();
    }
  }

  /** Un second Échap ferme la fenêtre sans demander. On la rouvre : le parent décide. */
  protected reopen(event: Event): void {
    if (event.target === this.dialog && this.dialog.isConnected) {
      this.dialog.showModal();
      this.dismiss.emit();
    }
  }

  protected askFromOutside(event: Event): void {
    // Le fond fait partie du <dialog> : un appui dessus vise donc la fenêtre elle-même.
    if (event.target === this.dialog) {
      this.dismiss.emit();
    }
  }

  private giveFocusBack(opener: Element | null): void {
    const target = opener?.isConnected ? opener : this.document.querySelector('main');
    if (target instanceof HTMLElement) {
      target.focus();
    }
  }
}
