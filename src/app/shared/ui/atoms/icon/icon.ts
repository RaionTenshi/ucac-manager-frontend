import { Component, computed, input } from '@angular/core';
import { IconName } from './icon-names';

export type IconSize = 'small' | 'medium' | 'large' | 'drawing';

const ICON_SIZE_CLASSES: Readonly<Record<IconSize, string>> = {
  small: 'size-5',
  medium: 'size-6',
  large: 'size-8',
  drawing: 'size-16',
};

/** Une icône prend la couleur du texte autour d'elle. Elle décore : le sens est toujours écrit à côté. */
@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input<IconSize>('medium');

  protected readonly address = computed(() => `icons.svg#${this.name()}`);
  protected readonly sizeClass = computed(() => ICON_SIZE_CLASSES[this.size()]);
}
