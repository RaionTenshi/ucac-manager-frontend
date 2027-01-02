import { booleanAttribute, Component, input, output } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { InitialsAvatar } from '../../atoms/initials-avatar/initials-avatar';
import { WallPerson } from './wall-person';

/** Un mur de personnes qui s'allument une par une. Le nom est toujours écrit. */
@Component({
  selector: 'app-people-wall',
  imports: [Icon, InitialsAvatar],
  templateUrl: './people-wall.html',
})
export class PeopleWall {
  readonly label = input.required<string>();
  readonly people = input.required<readonly WallPerson[]>();
  /** Faux : le mur se lit seulement. */
  readonly pressable = input(false, { transform: booleanAttribute });

  readonly press = output<number>();
}
