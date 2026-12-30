import { Component, computed, input } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { ReadinessItem } from './readiness-item';

/** Ce qui doit être réglé avant une action. Le verdict dit d'abord si l'on peut y aller. */
@Component({
  selector: 'app-readiness-checklist',
  imports: [Icon],
  templateUrl: './readiness-checklist.html',
  host: { class: 'block rounded-control border border-outline bg-surface p-4', role: 'status' },
})
export class ReadinessChecklist {
  readonly verdict = input.required<string>();
  readonly items = input.required<readonly ReadinessItem[]>();

  protected readonly blocked = computed(() => this.items().some((item) => !item.ready));
}
