import { Component, computed, input } from '@angular/core';

/** Une barre et son repère : ce qui est fait, ce qui est prévu au calendrier, et le but à atteindre. */
@Component({
  selector: 'app-bullet-bar',
  templateUrl: './bullet-bar.html',
  host: {
    class: 'relative block h-4',
    role: 'img',
    '[attr.aria-label]': 'label()',
  },
})
export class BulletBar {
  /** Tout ce que la barre montre, en mots : elle n'est qu'un dessin. */
  readonly label = input.required<string>();
  readonly done = input.required<number>();
  readonly planned = input.required<number>();
  /** `null` : aucun but annoncé, donc aucun repère. */
  readonly target = input.required<number | null>();

  /** On peut dépasser le but : le bout de la barre est alors ce qui est prévu. */
  private readonly max = computed(() => Math.max(this.target() ?? 0, this.planned(), this.done()));
  protected readonly parts = computed(() => {
    const target = this.target();
    return {
      done: this.percent(this.done()),
      planned: this.percent(this.planned()),
      target: target === null ? null : this.percent(target),
    };
  });

  private percent(value: number): number {
    return this.max() > 0 ? (value / this.max()) * 100 : 0;
  }
}
