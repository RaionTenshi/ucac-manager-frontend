import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';
import { PathStep } from './path-step';

/** Taille et teinte des marches : de plus en plus haut, de plus en plus foncé. */
const STAIR_CLASSES = [
  'w-4 bg-heat-1 lg:h-8',
  'w-7 bg-heat-2 lg:h-16',
  'w-10 bg-heat-3 lg:h-24',
  'w-13 bg-heat-4 lg:h-32',
  'w-16 bg-heat-5 lg:h-40',
] as const;

/**
 * Un chemin de niveaux, dessiné comme un escalier. Sur téléphone, la marche la plus haute est en
 * haut. Sur un grand écran, l'escalier monte vers la droite.
 */
@Component({
  selector: 'app-level-path',
  imports: [Icon, RouterLink],
  templateUrl: './level-path.html',
  host: { class: 'block' },
})
export class LevelPath {
  /** De la plus basse à la plus haute. */
  readonly steps = input.required<readonly PathStep[]>();
  readonly label = input.required<string>();
  readonly markIcon = input.required<IconName>();

  /** Au-delà de cinq marches, les suivantes gardent la plus grande taille. */
  protected stairClass(index: number): string {
    return STAIR_CLASSES[Math.min(index, STAIR_CLASSES.length - 1)] ?? '';
  }
}
