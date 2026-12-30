import { booleanAttribute, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ApiFailure } from '@core/http/models/api-failure';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Person } from '../../../models/person';
import { SITUATION_KEYS } from '../../../models/text-keys';
import { FullNamePipe } from '../../../pipes/full-name-pipe';

/** « Cette personne existe peut-être déjà » : rien n'est créé sans une réponse claire (USR-01). */
@Component({
  selector: 'app-duplicate-notice',
  imports: [Button, FullNamePipe, Icon, LocalDatePipe, TranslocoPipe],
  templateUrl: './duplicate-notice.html',
  host: { class: 'block rounded-card border border-outline bg-surface p-5', role: 'alert' },
})
export class DuplicateNotice {
  /** Le message du serveur. */
  readonly message = input.required<string>();
  readonly people = input.required<readonly Person[]>();
  /** Les fiches qui ressemblent n'ont pas pu être lues. */
  readonly failure = input<ApiFailure | null>(null);
  readonly saving = input(false, { transform: booleanAttribute });

  /** C'est bien cette personne. */
  readonly use = output<Person>();
  /** C'est quelqu'un d'autre : on peut la créer. */
  readonly confirmOther = output();

  protected readonly situationKeys = SITUATION_KEYS;
}
