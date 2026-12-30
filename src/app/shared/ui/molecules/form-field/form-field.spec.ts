import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField as FieldBinding, required } from '@angular/forms/signals';
import { Checkbox } from '../../atoms/checkbox/checkbox';
import { SelectInput } from '../../atoms/select-input/select-input';
import { TextInput } from '../../atoms/text-input/text-input';
import { FormField } from './form-field';

@Component({
  imports: [Checkbox, FieldBinding, FormField, SelectInput, TextInput],
  template: `
    <app-form-field label="Nom" [hint]="hint()" [error]="error()" required>
      <input appTextInput [formField]="site.name" />
    </app-form-field>
    <app-form-field label="Cycle">
      <select appSelectInput [formField]="site.cycle">
        <option value="1">Premier</option>
        <option value="2">Second</option>
      </select>
    </app-form-field>
    <app-form-field label="A des spécialités" layout="inline">
      <input type="checkbox" appCheckbox [formField]="site.special" />
    </app-form-field>
  `,
})
class TestHost {
  readonly model = signal({ name: 'Douala', cycle: '2', special: true });
  readonly site = form(this.model, (path) => {
    required(path.name);
  });
  readonly hint = signal<string | null>(null);
  readonly error = signal<string | null>(null);
}

describe('FormField', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;
  let page: HTMLElement;

  /** Trouve la zone de saisie comme un lecteur d'écran : par son nom. */
  function control(name: string): HTMLInputElement | HTMLSelectElement {
    const label = [...page.querySelectorAll('label')].find((one) =>
      one.textContent.trim().startsWith(name),
    );
    return label?.control as HTMLInputElement | HTMLSelectElement;
  }

  function descriptionOf(element: HTMLElement): string {
    const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
    return ids.map((id) => page.querySelector(`[id="${id}"]`)?.textContent.trim()).join(' / ');
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    await fixture.whenStable();
  });

  afterEach(() => page.remove());

  it('should link each name to its own control', () => {
    expect(control('Nom').value).toBe('Douala');
    expect(control('Cycle').value).toBe('2');
    expect((control('A des spécialités') as HTMLInputElement).checked).toBe(true);
  });

  it('should send what the user types to the form', () => {
    const name = control('Nom');
    name.value = 'Yaoundé';
    name.dispatchEvent(new Event('input'));
    control('A des spécialités').click();
    expect(host.model()).toEqual({ name: 'Yaoundé', cycle: '2', special: false });
  });

  it('should read the error, then the hint, with the control', async () => {
    const name = control('Nom');
    expect(name.hasAttribute('aria-describedby')).toBe(false);
    expect(name.hasAttribute('aria-invalid')).toBe(false);

    host.hint.set('La ville du campus');
    host.error.set('Ce nom est déjà utilisé.');
    await fixture.whenStable();
    expect(descriptionOf(name)).toBe('Ce nom est déjà utilisé. / La ville du campus');
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(control('Cycle').hasAttribute('aria-invalid')).toBe(false);
  });
});
