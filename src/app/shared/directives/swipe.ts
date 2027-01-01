import { Directive, output } from '@angular/core';

/** Plus court, c'est un doigt qui tremble ; plus haut que large, c'est la page qui défile. */
const SHORTEST_SWIPE = 60;

/** Le doigt glisse vers la gauche pour avancer, vers la droite pour revenir. Des boutons font pareil. */
@Directive({
  selector: '[appSwipe]',
  host: {
    '(touchstart)': 'start($event)',
    '(touchend)': 'finish($event)',
    '(touchcancel)': 'forget()',
  },
})
export class Swipe {
  readonly forward = output();
  readonly back = output();

  private origin: { readonly x: number; readonly y: number } | null = null;

  protected start(event: TouchEvent): void {
    const touch = event.touches.length === 1 ? event.touches[0] : undefined;
    this.origin = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  protected finish(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    if (this.origin && touch) {
      const [across, down] = [touch.clientX - this.origin.x, touch.clientY - this.origin.y];
      if (Math.abs(across) >= SHORTEST_SWIPE && Math.abs(across) > 2 * Math.abs(down)) {
        (across < 0 ? this.forward : this.back).emit();
      }
    }
    this.forget();
  }

  protected forget(): void {
    this.origin = null;
  }
}
