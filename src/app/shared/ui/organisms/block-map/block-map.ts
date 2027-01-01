import { Component, computed, input, output } from '@angular/core';
import { Button } from '../../atoms/button/button';
import { Icon } from '../../atoms/icon/icon';
import { MapBlock, MapColumn } from './map-column';

/** La hauteur donnée à une unité de taille, sur un grand écran. */
const REM_PER_UNIT = 2;

/**
 * Des blocs rangés en colonnes. Leur taille suit leur poids : la hauteur sur un grand écran, la barre
 * partout. Un poids inconnu a une barre en pointillés, jamais une taille inventée.
 */
@Component({
  selector: 'app-block-map',
  imports: [Button, Icon],
  templateUrl: './block-map.html',
  host: { class: 'grid gap-x-6 gap-y-8 lg:grid-cols-2' },
})
export class BlockMap {
  readonly columns = input.required<readonly MapColumn[]>();
  /** Le texte d'une colonne vide. */
  readonly emptyText = input.required<string>();
  /** Le bouton de chaque bloc, par exemple « Modifier ». `null` : la carte se lit seulement. */
  readonly actionLabel = input<string | null>(null);

  /** Le numéro du bloc choisi. */
  readonly choose = output<number>();

  private readonly largest = computed(() =>
    Math.max(1, ...this.columns().flatMap((one) => one.blocks.map((block) => block.size ?? 0))),
  );

  protected heightOf(block: MapBlock): string {
    return `${(block.size ?? 0) * REM_PER_UNIT}rem`;
  }

  protected percentOf(size: number): number {
    return (size / this.largest()) * 100;
  }
}
