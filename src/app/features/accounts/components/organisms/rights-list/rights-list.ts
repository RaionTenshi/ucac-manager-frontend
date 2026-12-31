import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { Right, Role } from '../../../models/role';
import { RightTextPipe } from '../../../pipes/right-text-pipe';
import { groupByDomain, useOf } from '../../../services/right-reading';
import { TargetLists } from '../../../services/scope-targets';
import { ScopeTag } from '../../molecules/scope-tag/scope-tag';

/** Ce que permet un rôle, rangé par domaine. Un droit qui ne sert à rien est signalé. */
@Component({
  selector: 'app-rights-list',
  imports: [Icon, RightTextPipe, ScopeTag, StatusChip, TranslocoPipe],
  templateUrl: './rights-list.html',
  host: { class: 'block' },
})
export class RightsList {
  readonly role = input.required<Role>();
  readonly rights = input.required<readonly Right[]>();
  readonly targets = input.required<TargetLists>();

  protected readonly groups = computed(() =>
    groupByDomain(
      this.role().grants.map((grant) => ({ grant, use: useOf(grant, this.rights()) })),
      ({ grant }) => grant.permission,
    ),
  );
}
