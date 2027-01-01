import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { localeOf } from '@shared/models/language';

/**
 * `full` écrit aussi le jour de la semaine : « mardi 12 janvier 2027 ». `weekday` n'écrit que lui, en
 * court : « mar. ». `dayNumber` n'écrit que le numéro : « 12 ».
 */
export type DateStyle = 'full' | 'long' | 'medium' | 'short' | 'weekday' | 'dayNumber';

const PART_STYLES: Readonly<Partial<Record<DateStyle, Intl.DateTimeFormatOptions>>> = {
  weekday: { weekday: 'short' },
  dayNumber: { day: 'numeric' },
};

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Écrit un jour du calendrier (« 2026-10-01 ») dans la langue affichée.
 * `pure: false` : le texte doit changer avec la langue, même si la date reste la même.
 */
@Pipe({ name: 'localDate', pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);
  private readonly formatters = new Map<string, Intl.DateTimeFormat>();

  transform(date: string | null | undefined, style: DateStyle = 'long'): string {
    if (!date || !CALENDAR_DATE.test(date)) {
      return '';
    }
    const time = Date.parse(date);
    return Number.isNaN(time) ? '' : this.formatterFor(style).format(time);
  }

  private formatterFor(style: DateStyle): Intl.DateTimeFormat {
    const locale = localeOf(this.transloco.activeLang());
    const key = `${locale} ${style}`;
    let formatter = this.formatters.get(key);
    if (!formatter) {
      // Un jour n'a pas d'heure. Sans UTC, il reculerait d'un jour à l'ouest de Greenwich.
      formatter = new Intl.DateTimeFormat(locale, {
        ...(style === 'weekday' || style === 'dayNumber'
          ? PART_STYLES[style]
          : { dateStyle: style }),
        timeZone: 'UTC',
      });
      this.formatters.set(key, formatter);
    }
    return formatter;
  }
}
