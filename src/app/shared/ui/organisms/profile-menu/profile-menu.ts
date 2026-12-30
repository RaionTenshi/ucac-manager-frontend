import { Menu, MenuItem, MenuTrigger } from '@angular/aria/menu';
import { Component, input, output } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { InitialsAvatar } from '../../atoms/initials-avatar/initials-avatar';
import { ChoiceOption } from '../../molecules/choice-switch/choice-option';

/** Le menu ouvert par les initiales : la langue et la déconnexion. */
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
  readonly logoutLabel = input.required<string>();

  readonly chooseLanguage = output<T>();
  readonly logout = output();

  protected select(value: T | null | undefined): void {
    if (value === null) {
      this.logout.emit();
    } else if (value !== undefined && value !== this.language()) {
      this.chooseLanguage.emit(value);
    }
  }
}
