import { booleanAttribute, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { Role } from '../../../models/role';
import { SCOPE_LOOKS } from '../../../models/scope-looks';
import { widestScopeOf } from '../../../services/right-reading';

/** Un rôle dans la liste : ce qu'il permet, en un coup d'œil. Toute la carte l'ouvre. */
@Component({
  selector: 'app-role-card',
  imports: [Icon, RouterLink, StatusChip, TranslocoPipe],
  templateUrl: './role-card.html',
  host: { class: 'block h-full' },
})
export class RoleCard {
  readonly role = input.required<Role>();
  readonly withoutEffect = input(false, { transform: booleanAttribute });

  protected readonly scope = computed(() => {
    const scope = widestScopeOf(this.role());
    return scope && SCOPE_LOOKS[scope];
  });
}
