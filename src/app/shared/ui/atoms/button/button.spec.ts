import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Button } from './button';

@Component({
  imports: [Button],
  template: `
    <form (submit)="sent()">
      <button appButton [loading]="loading()" (click)="pressed()">Fermer</button>
      <button appButton type="submit">Envoyer</button>
    </form>
  `,
})
class TestHost {
  readonly loading = signal(false);
  readonly pressed = vi.fn();
  readonly sent = vi.fn();
}

describe('Button', () => {
  let fixture: ComponentFixture<TestHost>;
  let close: HTMLButtonElement;
  let send: HTMLButtonElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    [close, send] = (fixture.nativeElement as HTMLElement).querySelectorAll(
      'button',
    ) as unknown as [HTMLButtonElement, HTMLButtonElement];
  });

  it('should not send a form unless it is asked to', () => {
    expect(close.type).toBe('button');
    expect(send.type).toBe('submit');
  });

  it('should refuse a second press while the action runs', async () => {
    close.click();
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    close.click();
    expect(fixture.componentInstance.pressed).toHaveBeenCalledTimes(1);
    expect(close.getAttribute('aria-busy')).toBe('true');
  });
});
