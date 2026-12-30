import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { localeOf } from '@shared/models/language';

/**
 * Écrit l'heure d'un moment précis (« 2027-01-12T08:00:00+01:00 »), à l'heure de l'appareil.
 * `pure: false` : le texte doit changer avec la langue.
 */
@Pipe({ name: 'localTime', pure: false })
export class LocalTimePipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);
  private readonly formatters = new Map<string, Intl.DateTimeFormat>();

  transform(moment: string): string {
    const time = Date.parse(moment);
    if (Number.isNaN(time)) {
      return '';
    }
    const locale = localeOf(this.transloco.activeLang());
    let formatter = this.formatters.get(locale);
    if (!formatter) {
      formatter = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
      this.formatters.set(locale, formatter);
    }
    return formatter.format(time);
  }
}
