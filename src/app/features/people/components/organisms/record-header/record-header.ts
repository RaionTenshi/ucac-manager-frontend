import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { initialsOf } from '@shared/ui/atoms/initials-avatar/initials-of';
import { Person } from '../../../models/person';
import { SEX_KEYS, SITUATION_ICONS, SITUATION_KEYS } from '../../../models/text-keys';
import { FullNamePipe } from '../../../pipes/full-name-pipe';
import { fullNameOf } from '../../../services/person-name';

/** Le haut d'une fiche, comme la page d'un album : qui est cette personne, et comment la joindre. */
@Component({
  selector: 'app-record-header',
  imports: [FullNamePipe, Icon, LocalDatePipe, TranslocoPipe],
  templateUrl: './record-header.html',
  host: { class: 'block rounded-card bg-primary p-6 text-on-primary shadow-card lg:p-8' },
})
export class RecordHeader {
  readonly person = input.required<Person>();
  readonly matricule = input<string | null>(null);
  /** Les noms des nationalités, déjà réunis. */
  readonly nationalities = input('');

  protected readonly sexKeys = SEX_KEYS;
  protected readonly situationKeys = SITUATION_KEYS;
  protected readonly situationIcons = SITUATION_ICONS;
  protected readonly initials = computed(() => initialsOf(fullNameOf(this.person())));
  protected readonly emails = computed(() =>
    [this.person().primaryEmail, this.person().secondaryEmail].filter((one) => one !== null),
  );
  protected readonly phones = computed(() =>
    [this.person().phone1, this.person().phone2].filter((one) => one !== null),
  );
}
