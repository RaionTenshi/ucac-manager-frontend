import {
  booleanAttribute,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DayRange, monthsBetween } from '@core/calendar/services/calendar-month';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { monthWithin } from '../../../services/period-address';

const WHOLE_YEAR = 'year';
const TWO_DATES = 'dates';

/** Toute l'année, un mois, ou deux dates. */
@Component({
  selector: 'app-period-choice',
  imports: [FormField, SelectInput, TextInput, TranslocoPipe],
  providers: [LocalDatePipe],
  templateUrl: './period-choice.html',
  host: { class: 'flex flex-wrap items-end gap-4' },
})
export class PeriodChoice {
  private readonly dates = inject(LocalDatePipe);
  private readonly transloco = inject(TranslocoService);

  readonly year = input.required<DayRange>();
  /** `null` : toute l'année. */
  readonly period = input.required<DayRange | null>();
  readonly allowsWholeYear = input(false, { transform: booleanAttribute });

  readonly choose = output<DayRange | null>();

  protected readonly options = computed(() => {
    const text = (key: string) =>
      this.transloco.translate<string>(key, {}, this.transloco.activeLang());
    return [
      ...(this.allowsWholeYear()
        ? [{ value: WHOLE_YEAR, label: text('presence.period.wholeYear') }]
        : []),
      ...monthsBetween(this.year().from, this.year().to).map((month) => ({
        value: month,
        label: this.dates.transform(`${month}-01`, 'month'),
      })),
      { value: TWO_DATES, label: text('presence.period.dates') },
    ];
  });
  /** Le choix de la liste. Une période qui n'est pas un mois entier vient de deux dates. */
  protected readonly kind = linkedSignal(() => {
    const [period, year] = [this.period(), this.year()];
    if (period === null) {
      return WHOLE_YEAR;
    }
    const month = monthsBetween(year.from, year.to).find((one) => {
      const days = monthWithin(one, year);
      return days.from === period.from && days.to === period.to;
    });
    return month ?? TWO_DATES;
  });
  protected readonly showsDates = computed(() => this.kind() === TWO_DATES);
  private readonly known = computed(() => this.period() ?? this.year());
  protected readonly from = linkedSignal(() => this.known().from);
  protected readonly to = linkedSignal(() => this.known().to);
  /** Une fin avant le début ne veut rien dire : on le dit, et on n'envoie rien. */
  protected readonly isBackwards = computed(
    () => this.from() !== '' && this.to() !== '' && this.from() > this.to(),
  );

  protected chooseKind(kind: string): void {
    this.kind.set(kind);
    if (kind === WHOLE_YEAR) {
      this.choose.emit(null);
    } else if (kind !== TWO_DATES) {
      this.choose.emit(monthWithin(kind, this.year()));
    }
  }

  protected changeDates(): void {
    if (this.from() && this.to() && !this.isBackwards()) {
      this.choose.emit({ from: this.from(), to: this.to() });
    }
  }
}
