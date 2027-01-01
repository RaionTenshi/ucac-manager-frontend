import { Component, computed, input, model, output, signal } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { plain } from '@shared/ui/organisms/search-select/search-options';
import { TeachingUnit } from '../../../models/teaching-unit';
import { ModuleTitlePipe } from '../../../pipes/module-title-pipe';

let lastPickerNumber = 0;

/**
 * Choisir une UE. Ses modules sont écrits, car plusieurs UE du catalogue portent le même numéro.
 * Marche dans un formulaire avec `[formField]`, comme un champ normal.
 */
@Component({
  selector: 'app-unit-picker',
  imports: [ModuleTitlePipe, SearchBox, Skeleton, TranslocoPipe],
  templateUrl: './unit-picker.html',
  host: { class: 'block' },
})
export class UnitPicker implements FormValueControl<number | null> {
  readonly label = input.required<string>();
  /** `null` pendant le chargement. */
  readonly units = input.required<readonly TeachingUnit[] | null>();
  /** Les UE de ce numéro sont signalées : sans doute la nouvelle version. */
  readonly sameNumber = input<string | null>(null);
  readonly value = model<number | null>(null);
  readonly touch = output();

  protected readonly groupName = `unit-${++lastPickerNumber}`;
  protected readonly query = signal('');
  protected readonly shown = computed(() => {
    const wanted = plain(this.query());
    return (this.units() ?? []).filter((unit) =>
      [
        unit.number,
        unit.code ?? '',
        ...unit.modules.flatMap((one) => [one.title, one.titleEn ?? '']),
      ]
        .map(plain)
        .some((text) => text.includes(wanted)),
    );
  });
}
