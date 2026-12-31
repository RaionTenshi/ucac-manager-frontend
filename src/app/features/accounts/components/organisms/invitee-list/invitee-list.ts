import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Invitee } from '../../../models/invitation';
import { OBSTACLE_LOOKS } from '../../../models/status-looks';

/** Les personnes sans connexion : à cocher, ou à corriger d'abord sur leur fiche. */
@Component({
  selector: 'app-invitee-list',
  imports: [
    Checkbox,
    FullNamePipe,
    InitialsAvatar,
    RouterLink,
    StatusChip,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './invitee-list.html',
  host: { class: 'block' },
})
export class InviteeList {
  readonly people = input.required<readonly Invitee[]>();
  /** Les numéros des personnes déjà choisies, sur cette page ou une autre. */
  readonly chosen = input.required<ReadonlySet<number>>();

  readonly pick = output<Invitee>();
  /** Coche ou décoche toute la page. */
  readonly togglePage = output<boolean>();

  protected readonly looks = OBSTACLE_LOOKS;
  protected readonly selectable = computed(() => this.people().every((one) => !one.obstacle));
  protected readonly allChosen = computed(() =>
    this.people().every((one) => this.chosen().has(one.personId)),
  );
}
