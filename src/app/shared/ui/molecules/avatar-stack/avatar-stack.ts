import { Component, computed, input } from '@angular/core';
import { InitialsAvatar } from '../../atoms/initials-avatar/initials-avatar';

const MOST_SHOWN = 4;

/** Plusieurs personnes, l'une contre l'autre. Leurs noms complets s'écrivent à côté. */
@Component({
  selector: 'app-avatar-stack',
  imports: [InitialsAvatar],
  templateUrl: './avatar-stack.html',
  host: { class: 'flex shrink-0 items-center -space-x-2', 'aria-hidden': 'true' },
})
export class AvatarStack {
  readonly names = input.required<readonly string[]>();

  protected readonly shown = computed(() => this.names().slice(0, MOST_SHOWN));
  protected readonly others = computed(() => this.names().length - this.shown().length);
}
