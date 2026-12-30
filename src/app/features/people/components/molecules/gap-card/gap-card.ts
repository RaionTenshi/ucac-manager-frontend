import { booleanAttribute, Component, input, output } from '@angular/core';
import { Icon } from '@shared/ui/atoms/icon/icon';

/** Une valeur qui manque, et dans combien de dossiers. Zéro devient une coche : c'est fini. */
@Component({
  selector: 'app-gap-card',
  imports: [Icon],
  templateUrl: './gap-card.html',
  host: { class: 'block' },
})
export class GapCard {
  readonly label = input.required<string>();
  readonly count = input.required<number>();
  /** Le nombre, écrit dans la langue affichée. */
  readonly countText = input.required<string>();
  readonly selected = input(false, { transform: booleanAttribute });

  readonly choose = output();
}
