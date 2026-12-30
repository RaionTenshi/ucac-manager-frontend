import { Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ApiFailure } from '@core/http/models/api-failure';
import { Page } from '@core/http/models/page';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { PersonSummary } from '../../../models/person';
import { SITUATION_KEYS } from '../../../models/text-keys';
import { FullNamePipe } from '../../../pipes/full-name-pipe';

/** Chercher quelqu'un parmi toutes les personnes, puis le choisir, ou en créer un nouveau. */
@Component({
  selector: 'app-person-picker',
  imports: [
    Button,
    ErrorState,
    FullNamePipe,
    Icon,
    InitialsAvatar,
    LocalDatePipe,
    LocalNumberPipe,
    SearchBox,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './person-picker.html',
  host: { class: 'block' },
})
export class PersonPicker {
  readonly label = input.required<string>();
  readonly query = input.required<string>();
  /** `null` pendant la recherche. */
  readonly found = input.required<Page<PersonSummary> | null>();
  readonly failure = input<ApiFailure | null>(null);

  readonly find = output<string>();
  readonly retry = output();
  readonly pick = output<PersonSummary>();
  readonly create = output();

  protected readonly situationKeys = SITUATION_KEYS;
}
