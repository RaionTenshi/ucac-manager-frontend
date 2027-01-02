import {
  booleanAttribute,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PRESENCE_STATUS_LOOKS } from '@core/presence/models/presence-status';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { SheetStudent } from '../../../models/presence-sheet';
import { CHOSEN_STATUSES, ChosenStatus } from '../../../models/status-change';
import { isLateForNothing, shownStatusOf, signedCountOf } from '../../../services/status-review';

/** Un étudiant à la fin d'une séance : son statut, ses signatures, et ce qu'on peut changer. */
@Component({
  selector: 'app-status-row',
  imports: [Button, ChoiceSwitch, FullNamePipe, Icon, StatusChip, TranslocoPipe],
  templateUrl: './status-row.html',
  host: { class: 'flex flex-col gap-3 rounded-card bg-surface p-4 shadow-card' },
})
export class StatusRow {
  private readonly transloco = inject(TranslocoService);

  readonly student = input.required<SheetStudent>();
  /** Le statut choisi, pas encore enregistré. */
  readonly draft = input<ChosenStatus | null>(null);
  /** Combien de signatures ont été ouvertes. */
  readonly opened = input.required<number>();
  readonly editable = input(false, { transform: booleanAttribute });
  readonly justifiable = input(false, { transform: booleanAttribute });

  readonly choose = output<ChosenStatus>();
  readonly justify = output();

  protected readonly reasonShown = signal(false);
  private readonly status = computed(() => shownStatusOf(this.student()));
  protected readonly look = computed(() => {
    const status = this.status();
    return status && PRESENCE_STATUS_LOOKS[status];
  });
  protected readonly isSuggested = computed(
    () => this.student().status === null && this.status() !== null,
  );
  protected readonly signed = computed(() => signedCountOf(this.student()));
  protected readonly value = computed(() => this.draft() ?? this.status() ?? '');
  protected readonly lateForNothing = computed(() =>
    isLateForNothing(this.student(), this.draft() ?? this.status()),
  );
  protected readonly canJustify = computed(
    () =>
      this.justifiable() &&
      this.draft() === null &&
      (this.status() === 'ABSENT' || this.status() === 'LATE'),
  );

  protected options() {
    return CHOSEN_STATUSES.map((value) => ({
      value,
      label: this.transloco.translate<string>(
        PRESENCE_STATUS_LOOKS[value].key,
        {},
        this.transloco.activeLang(),
      ),
    }));
  }

  protected chooseStatus(value: string): void {
    const chosen = CHOSEN_STATUSES.find((one) => one === value);
    if (chosen) {
      this.choose.emit(chosen);
    }
  }
}
