import { Component, computed, input } from '@angular/core';

export type SkeletonShape = 'block' | 'circle';

const SKELETON_SHAPE_CLASSES: Readonly<Record<SkeletonShape, string>> = {
  block: 'rounded-control',
  circle: 'rounded-full',
};

/** Une forme vide à la place d'un contenu qui charge. Sa taille se donne avec des classes : `h-6 w-40`. */
@Component({
  selector: 'app-skeleton',
  templateUrl: './skeleton.html',
  host: { class: 'block bg-track', '[class]': 'shapeClass()', 'aria-hidden': 'true' },
})
export class Skeleton {
  readonly shape = input<SkeletonShape>('block');

  protected readonly shapeClass = computed(() => SKELETON_SHAPE_CLASSES[this.shape()]);
}
