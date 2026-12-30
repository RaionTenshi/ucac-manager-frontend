import { Menu, MenuItem, MenuTrigger } from '@angular/aria/menu';
import { Component, input, output } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { InitialsAvatar } from '../../atoms/initials-avatar/initials-avatar';
import { ChoiceOption } from '../../molecules/choice-switch/choice-option';

/** La valeur de « Ma fiche » : elle ne peut pas être confondue avec une langue. */
const RECORD_CHOICE = Symbol('record');

/** Le menu ouvert par les initiales : sa fiche, la langue et la déconnexion. */
@Component({
  selector: 'app-profile-menu',
  imports: [Icon, InitialsAvatar, Menu, MenuItem, MenuTrigger],
  templateUrl: './profile-menu.html',
  host: { class: 'relative block' },
})
export class ProfileMenu<T extends string> {
  readonly name = input.required<string>();
  /** Nom du bouton pour un lecteur d'écran. */
  readonly label = input.required<string>();
  readonly languages = input.required<readonly ChoiceOption<T>[]>();
  readonly language = input.required<T>();
  readonly recordLabel = input.required<string>();
  readonly logoutLabel = input.required<string>();

  readonly chooseLanguage = output<T>();
  readonly openRecord = output();
  readonly logout = output();

  protected readonly recordChoice = RECORD_CHOICE;

  protected select(value: T | typeof RECORD_CHOICE | null | undefined): void {
    if (value === RECORD_CHOICE) {
      this.openRecord.emit();
    } else if (value === null) {
      this.logout.emit();
    } else if (value !== undefined && value !== this.language()) {
      this.chooseLanguage.emit(value);
    }
  }
}
