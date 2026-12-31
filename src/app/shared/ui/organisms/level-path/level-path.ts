import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';
import { PathStep } from './path-step';

/** Taille et teinte des marches : de plus en plus haut, de plus en plus foncé. */
const STAIR_CLASSES = [
  { size: 'w-4 lg:h-8', color: 'bg-heat-1' },
  { size: 'w-7 lg:h-16', color: 'bg-heat-2' },
  { size: 'w-10 lg:h-24', color: 'bg-heat-3' },
  { size: 'w-13 lg:h-32', color: 'bg-heat-4' },
  { size: 'w-16 lg:h-40', color: 'bg-heat-5' },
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
  protected stairClass(index: number, reached: boolean): string {
    const stair = STAIR_CLASSES[Math.min(index, STAIR_CLASSES.length - 1)] ?? STAIR_CLASSES[0];
    return `${stair.size} ${reached ? stair.color : 'bg-track'}`;
  }
}
