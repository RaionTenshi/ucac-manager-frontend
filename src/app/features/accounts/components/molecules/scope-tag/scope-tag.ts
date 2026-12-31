import { Component, computed, input } from '@angular/core';
import { Grant } from '@core/auth/models/grant';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SCOPE_LOOKS } from '../../../models/scope-looks';
import { ScopeTextPipe } from '../../../pipes/scope-text-pipe';
import { TargetLists } from '../../../services/scope-targets';

/** Jusqu'où va un droit : un dessin, un mot, et la cible s'il y en a une. */
@Component({
  selector: 'app-scope-tag',
  imports: [Icon, ScopeTextPipe],
  templateUrl: './scope-tag.html',
  host: { class: 'inline-flex items-center gap-2 font-semibold' },
})
export class ScopeTag {
  readonly grant = input.required<Omit<Grant, 'permission'>>();
  readonly targets = input.required<TargetLists>();

  protected readonly icon = computed(() => SCOPE_LOOKS[this.grant().scope].icon);
}
