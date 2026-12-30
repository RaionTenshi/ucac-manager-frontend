import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalDialog } from './modal-dialog';

@Component({
  imports: [ModalDialog],
  template: `
    <main tabindex="-1">
      <button type="button">Ouvrir</button>
      @if (opened()) {
        <dialog appModalDialog (dismiss)="dismissed()"><p>Contenu</p></dialog>
      }
    </main>
  `,
})
class TestHost {
  readonly opened = signal(false);
  readonly dismissed = vi.fn();
}

describe('ModalDialog', () => {
  let fixture: ComponentFixture<TestHost>;
  const showModal = vi.fn();

  const find = (selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);

  beforeEach(async () => {
    showModal.mockReset();
    // Le faux navigateur des tests ne sait pas ouvrir une fenêtre.
    HTMLDialogElement.prototype.showModal = showModal;
    fixture = TestBed.createComponent(TestHost);
    document.body.append(fixture.nativeElement as HTMLElement);
    await fixture.whenStable();
    find('button')?.focus();
    fixture.componentInstance.opened.set(true);
    await fixture.whenStable();
  });

  afterEach(() => (fixture.nativeElement as HTMLElement).remove());

  it('should open above the page, then give the keyboard back', async () => {
    expect(showModal).toHaveBeenCalledTimes(1);
    find('button')?.blur();
    fixture.componentInstance.opened.set(false);
    await fixture.whenStable();
    expect(document.activeElement).toBe(find('button'));
  });

  it('should let the parent decide when the user wants to close', () => {
    const escape = new Event('cancel', { cancelable: true });
    find('dialog')?.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    find('dialog')?.click();
    expect(fixture.componentInstance.dismissed).toHaveBeenCalledTimes(2);
  });

  it('should not close on a press inside', () => {
    find('p')?.click();
    expect(fixture.componentInstance.dismissed).not.toHaveBeenCalled();
  });
});
