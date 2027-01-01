import { booleanAttribute, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Progression } from '@core/progressions/models/progression';
import { YEAR_RESULT_LOOKS } from '@core/progressions/models/year-result-looks';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { yearNameOf } from '../../../services/path-rules';

/** Une année du parcours d'un étudiant, avec tout ce qui s'y est passé. */
@Component({
  selector: 'app-path-year-card',
  imports: [Icon, LocalDatePipe, RouterLink, StatusChip, TextLink, TranslocoPipe],
  templateUrl: './path-year-card.html',
  host: { class: 'block h-full rounded-card bg-surface p-5 shadow-card' },
})
export class PathYearCard {
  readonly line = input.required<Progression>();
  /** L'utilisateur peut lire le programme de cette classe. */
  readonly showsProgramme = input(false, { transform: booleanAttribute });

  protected readonly yearName = computed(() => yearNameOf(this.line()));
  protected readonly look = computed(() => YEAR_RESULT_LOOKS[this.line().result]);
}
