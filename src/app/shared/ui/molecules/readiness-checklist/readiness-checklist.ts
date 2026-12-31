import { booleanAttribute, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../atoms/icon/icon';
import { TextLink } from '../../atoms/text-link/text-link';
import { READINESS_LOOKS, ReadinessLevel } from './readiness-looks';
import { ReadinessItem } from './readiness-item';

/** Ce qui doit être réglé avant une action. Le verdict dit d'abord si l'on peut y aller. */
@Component({
  selector: 'app-readiness-checklist',
  imports: [Icon, RouterLink, TextLink],
  templateUrl: './readiness-checklist.html',
  host: { class: 'block rounded-control border border-outline bg-surface p-4', role: 'status' },
})
export class ReadinessChecklist {
  readonly verdict = input.required<string>();
  readonly items = input.required<readonly ReadinessItem[]>();
  /** Montre toute la liste au lieu de la faire défiler : quand elle est le sujet de la page. */
  readonly full = input(false, { transform: booleanAttribute });

  protected readonly looks = READINESS_LOOKS;
  protected readonly blocked = computed(() => this.items().some((item) => !item.ready));

  protected levelOf(item: ReadinessItem): ReadinessLevel {
    if (!item.ready) {
      return 'blocking';
    }
    return item.warning ? 'warning' : 'ready';
  }
}
