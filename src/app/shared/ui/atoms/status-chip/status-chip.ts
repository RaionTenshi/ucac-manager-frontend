import { Component, computed, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-names';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'inactive';

const STATUS_TONE_CLASSES: Readonly<Record<StatusTone, string>> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  info: 'text-info',
  inactive: 'text-content-muted',
};

/** Un état : toujours une icône et un mot, jamais la couleur seule. */
@Component({
  selector: 'app-status-chip',
  imports: [Icon],
  templateUrl: './status-chip.html',
  host: {
    class: 'inline-flex items-center gap-1 rounded-control bg-surface px-2 py-1 font-semibold',
    '[class]': 'toneClass()',
  },
})
export class StatusChip {
  readonly tone = input.required<StatusTone>();
  readonly icon = input.required<IconName>();

  protected readonly toneClass = computed(() => STATUS_TONE_CLASSES[this.tone()]);
}
