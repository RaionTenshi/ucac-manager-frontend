import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { Icon } from '../../atoms/icon/icon';
import { TextInput } from '../../atoms/text-input/text-input';
import { matchingOptions, mergeChoice, SearchOption } from './search-options';

/**
 * Choisir plusieurs éléments dans une longue liste, en tapant quelques lettres. Marche dans un
 * formulaire avec `[formField]`, comme un champ normal.
 */
@Component({
  selector: 'app-search-select',
  imports: [Combobox, ComboboxPopup, ComboboxWidget, Icon, Listbox, Option, TextInput],
  templateUrl: './search-select.html',
  host: { class: 'relative block' },
})
export class SearchSelect implements FormValueControl<readonly number[]> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** `null` pendant le chargement. */
  readonly options = input.required<readonly SearchOption[] | null>();
  readonly placeholder = input('');
  readonly listLabel = input.required<string>();
  readonly removeLabel = input.required<string>();
  readonly emptyLabel = input.required<string>();

  /** Les numéros choisis. */
  readonly value = model<readonly number[]>([]);
  readonly touch = output();

  protected readonly query = signal('');
  protected readonly expanded = signal(false);
  protected readonly shown = computed(() => matchingOptions(this.options() ?? [], this.query()));
  protected readonly chosen = computed(() =>
    (this.options() ?? []).filter((one) => this.value().includes(one.id)),
  );
  protected readonly chosenAmongShown = computed(() =>
    this.value().filter((id) => this.shown().some((one) => one.id === id)),
  );

  protected choose(chosenAmongShown: readonly number[]): void {
    const next = mergeChoice(this.value(), this.shown(), chosenAmongShown);
    const same =
      next.length === this.value().length && next.every((id) => this.value().includes(id));
    if (!same) {
      this.change(next);
    }
  }

  protected remove(id: number): void {
    this.change(this.value().filter((one) => one !== id));
  }

  /** Prévient aussi comme un champ normal : le formulaire autour apprend qu'il a été modifié. */
  private change(next: readonly number[]): void {
    this.value.set(next);
    this.host.nativeElement.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
