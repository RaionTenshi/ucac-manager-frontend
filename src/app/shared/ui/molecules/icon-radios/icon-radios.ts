import { Component, input, output } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';

export interface IconRadio<T extends string> {
  readonly value: T;
  /** Texte affiché, déjà traduit. */
  readonly label: string;
  readonly icon: IconName;
  readonly disabled: boolean;
}

let lastGroupNumber = 0;

/** Un seul choix parmi quelques-uns, chacun avec son dessin. Rien n'est choisi d'avance. */
@Component({
  selector: 'app-icon-radios',
  imports: [Icon],
  templateUrl: './icon-radios.html',
  host: { class: 'block' },
})
export class IconRadios<T extends string> {
  readonly label = input.required<string>();
  readonly options = input.required<readonly IconRadio<T>[]>();
  readonly value = input.required<T | null>();

  readonly choose = output<T>();

  protected readonly name = `radios-${++lastGroupNumber}`;
}
