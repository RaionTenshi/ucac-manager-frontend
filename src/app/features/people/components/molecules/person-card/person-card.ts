import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';

/** Une personne dans une liste. Toute la carte ouvre sa fiche. Ses états se posent dedans. */
@Component({
  selector: 'app-person-card',
  imports: [Icon, InitialsAvatar, RouterLink],
  templateUrl: './person-card.html',
  host: { class: 'block' },
})
export class PersonCard {
  readonly personId = input.required<number>();
  readonly name = input.required<string>();
  readonly detail = input<string | null>(null);
}
