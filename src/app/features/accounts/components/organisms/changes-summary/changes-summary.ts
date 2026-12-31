import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Right } from '../../../models/role';
import { RightTextPipe } from '../../../pipes/right-text-pipe';
import { ScopeTextPipe } from '../../../pipes/scope-text-pipe';
import { GrantChanges } from '../../../services/role-draft';
import { TargetLists } from '../../../services/scope-targets';

/** Ce qui va changer dans un rôle, avant d'enregistrer : ajouté, changé, retiré. */
@Component({
  selector: 'app-changes-summary',
  imports: [Icon, RightTextPipe, ScopeTextPipe, TranslocoPipe],
  templateUrl: './changes-summary.html',
  host: { class: 'flex flex-col gap-5' },
})
export class ChangesSummary {
  readonly changes = input.required<GrantChanges>();
  readonly rights = input.required<readonly Right[]>();
  readonly targets = input.required<TargetLists>();
}
