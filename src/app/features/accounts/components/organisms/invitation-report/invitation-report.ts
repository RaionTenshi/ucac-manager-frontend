import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Invitee } from '../../../models/invitation';
import { InvitationRefusal } from '../../../services/invitation-run';

/** Le résultat d'un envoi : combien sont parties, puis chaque refus avec sa cause et quoi faire. */
@Component({
  selector: 'app-invitation-report',
  imports: [Button, FullNamePipe, Icon, RouterLink, TextLink, TranslocoPipe],
  templateUrl: './invitation-report.html',
  host: { class: 'block' },
})
export class InvitationReport {
  readonly sentCount = input.required<number>();
  readonly refusals = input.required<readonly InvitationRefusal[]>();
  /** Ceux dont on ne sait pas si l'email est parti. */
  readonly unknown = input.required<readonly Invitee[]>();
  readonly canRetry = input(true, { transform: booleanAttribute });

  readonly inviteWithoutRole = output<readonly Invitee[]>();

  /** Le rôle est déjà prévu pour plus tard : l'invitation n'est pas partie, mais elle peut l'être. */
  protected readonly roleAlreadyPlanned = computed(() =>
    this.refusals()
      .filter(({ result }) => result.errorCode === 'ROLE_ALREADY_HELD')
      .map(({ person }) => person),
  );
}
