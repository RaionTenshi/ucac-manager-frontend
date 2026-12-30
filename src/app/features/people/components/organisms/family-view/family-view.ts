import { booleanAttribute, Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { FamilyLink } from '../../../models/family';
import { PARENT_KIND_KEYS } from '../../../models/text-keys';
import { FullNamePipe } from '../../../pipes/full-name-pipe';
import { familyOrder } from '../../../services/family-rules';

/** Les parents d'un étudiant, ou les enfants d'un parent. Chacun mène à sa propre fiche. */
@Component({
  selector: 'app-family-view',
  imports: [
    Button,
    EmptyState,
    FullNamePipe,
    Icon,
    InitialsAvatar,
    RouterLink,
    StatusChip,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './family-view.html',
  host: { class: 'block' },
})
export class FamilyView {
  readonly links = input.required<readonly FamilyLink[]>();
  readonly emptyText = input.required<string>();
  readonly editable = input(false, { transform: booleanAttribute });

  readonly correct = output<FamilyLink>();
  readonly end = output<FamilyLink>();

  /** Les liens terminés ne se montrent que sur demande. */
  protected readonly showEnded = signal(false);
  protected readonly kindKeys = PARENT_KIND_KEYS;
  protected readonly endedCount = computed(
    () => this.links().filter((link) => !link.active).length,
  );
  protected readonly shown = computed(() =>
    familyOrder(this.links()).filter((link) => link.active || this.showEnded()),
  );
}
