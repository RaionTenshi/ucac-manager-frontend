import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { BlockPhase, TimeBlock } from '@shared/models/time-block';
import { Icon } from '../../atoms/icon/icon';

const PHASE_CLASSES: Readonly<Record<BlockPhase, string>> = {
  upcoming: 'border border-l-4 border-outline border-l-primary bg-surface text-content',
  running: 'border-2 border-primary bg-surface text-content',
  past: 'border border-outline bg-surface text-content-muted',
  cancelled: 'border border-dashed border-outline bg-surface text-content-muted',
  missed: 'border border-outline bg-surface text-content-muted',
};
const HIGHLIGHT_CLASSES = 'bg-primary text-on-primary shadow-card';

/** Un moment du calendrier. Appuyer dessus montre son détail. */
@Component({
  selector: 'app-time-block',
  imports: [Icon],
  templateUrl: './time-block-card.html',
  // La hauteur se donne de l'extérieur : le bouton remplit toujours tout le bloc.
  host: { class: 'flex' },
})
export class TimeBlockCard {
  readonly block = input.required<TimeBlock>();
  /** Dans une grille : moins de marge, et le détail seulement s'il y a la place. */
  readonly compact = input(false, { transform: booleanAttribute });

  readonly choose = output();

  protected readonly classes = computed(() => {
    const { highlighted, phase } = this.block();
    return `${highlighted ? HIGHLIGHT_CLASSES : PHASE_CLASSES[phase]} ${this.compact() ? 'p-1.5 leading-tight' : 'p-4'}`;
  });
}
