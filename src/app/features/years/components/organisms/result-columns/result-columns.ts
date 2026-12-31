import { Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Progression, YearResult } from '@core/progressions/models/progression';
import { YEAR_RESULT_LOOKS } from '@core/progressions/models/year-result-looks';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { RESULT_GROUP_KEYS } from '../../../models/year-texts';
import { RESULT_ORDER } from '../../../services/result-rules';
import { StudentLine } from '../../molecules/student-line/student-line';

/** Un étudiant, et ce que l'utilisateur peut faire pour lui. */
export interface ResultLine {
  readonly line: Progression;
  readonly selectable: boolean;
  readonly canChoosePath: boolean;
}

interface ResultColumn {
  readonly result: YearResult;
  readonly lines: readonly ResultLine[];
  readonly selectableIds: readonly number[];
}

/**
 * Les étudiants rangés par résultat : une colonne chacun sur un grand écran, les uns sous les autres
 * sur téléphone. Une colonne vide ne s'affiche pas.
 */
@Component({
  selector: 'app-result-columns',
  imports: [Checkbox, Icon, LocalNumberPipe, StudentLine, TranslocoPipe],
  templateUrl: './result-columns.html',
  host: { class: 'flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-4' },
})
export class ResultColumns {
  readonly lines = input.required<readonly ResultLine[]>();
  /** Les numéros des étudiants cochés. */
  readonly chosen = input.required<ReadonlySet<number>>();

  readonly pick = output<number>();
  /** Coche ou décoche toute une colonne. */
  readonly pickAll = output<{ readonly ids: readonly number[]; readonly chosen: boolean }>();
  readonly choosePath = output<Progression>();

  protected readonly looks = YEAR_RESULT_LOOKS;
  protected readonly groupKeys = RESULT_GROUP_KEYS;
  protected readonly columns = computed<readonly ResultColumn[]>(() =>
    RESULT_ORDER.map((result) => {
      const lines = this.lines().filter((one) => one.line.result === result);
      const selectableIds = lines.filter((one) => one.selectable).map((one) => one.line.personId);
      return { result, lines, selectableIds };
    }).filter((column) => column.lines.length > 0),
  );

  protected allChosen(column: ResultColumn): boolean {
    return column.selectableIds.every((id) => this.chosen().has(id));
  }
}
