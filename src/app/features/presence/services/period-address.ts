import { Params } from '@angular/router';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { currentYearOf } from '@core/academic-years/services/year-reading';
import { DayRange, daysOfMonth, monthOf } from '@core/calendar/services/calendar-month';
import { calendarDayFrom } from '@core/calendar/services/calendar-week';
import { wholeNumber } from '@core/routing/address-number';

/** La période écrite dans l'adresse. Une adresse fausse est ignorée. */
export function periodFrom(params: Params): DayRange | null {
  const [from, to] = [
    calendarDayFrom(textOf(params['from'])),
    calendarDayFrom(textOf(params['to'])),
  ];
  return from && to && from <= to ? { from, to } : null;
}

/** L'année de l'adresse, sinon celle qui est ouverte. */
export function yearFrom(years: readonly AcademicYear[], params: Params): AcademicYear | null {
  const asked = wholeNumber(textOf(params['year']), 1);
  return years.find((one) => one.id === asked) ?? currentYearOf(years);
}

/** La partie du mois qui est dans l'année : une année peut commencer le 15. */
export function monthWithin(month: string, year: DayRange): DayRange {
  const { from, to } = daysOfMonth(month);
  return { from: from > year.from ? from : year.from, to: to < year.to ? to : year.to };
}

/** Le mois d'aujourd'hui s'il est dans l'année, sinon son premier mois. */
export function usualMonthOf(year: DayRange, today: string): DayRange {
  const inside = year.from <= today && today <= year.to;
  return monthWithin(monthOf(inside ? today : year.from), year);
}

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
