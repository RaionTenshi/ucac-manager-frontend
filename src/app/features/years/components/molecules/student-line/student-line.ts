import { booleanAttribute, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Progression } from '@core/progressions/models/progression';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';

/** Un étudiant d'une colonne de résultats : le cocher, ouvrir son parcours, choisir son PFI. */
@Component({
  selector: 'app-student-line',
  imports: [Button, Checkbox, FullNamePipe, RouterLink, StatusChip, TextLink, TranslocoPipe],
  templateUrl: './student-line.html',
  host: { class: 'flex items-start gap-3 rounded-control border border-outline bg-surface p-3' },
})
export class StudentLine {
  readonly line = input.required<Progression>();
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly chosen = input(false, { transform: booleanAttribute });
  readonly canChoosePath = input(false, { transform: booleanAttribute });

  readonly pick = output();
  readonly choosePath = output();
}
