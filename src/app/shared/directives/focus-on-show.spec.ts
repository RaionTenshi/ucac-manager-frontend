import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FocusOnShow } from './focus-on-show';

@Component({
  imports: [FocusOnShow],
  template: `@if (shown()) {
    <h2 appFocusOnShow>Étape 2</h2>
  }`,
})
class TestHost {
  readonly shown = signal(false);
}

describe('FocusOnShow', () => {
  it('should move the focus to the title of the step that appears', async () => {
    const fixture = TestBed.createComponent(TestHost);
    document.body.append(fixture.nativeElement as HTMLElement);
    await fixture.whenStable();
    fixture.componentInstance.shown.set(true);
    await fixture.whenStable();
    expect(document.activeElement?.textContent).toBe('Étape 2');
  });
});
