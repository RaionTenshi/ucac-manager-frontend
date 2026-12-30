import { Component, input } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';

/** Une information sur toute l'app : hors ligne, nouvelle version. L'action se pose dedans. */
@Component({
  selector: 'app-notice-banner',
  imports: [Icon],
  templateUrl: './notice-banner.html',
  host: {
    class: 'flex flex-wrap items-center gap-3 border-b border-outline bg-surface px-4 py-3',
    role: 'status',
  },
})
export class NoticeBanner {
  readonly icon = input.required<IconName>();
  readonly message = input.required<string>();
}
