import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { localeOf } from '@shared/models/language';

const DEFAULT_MAX_DECIMALS = 2;

/**
 * Écrit un nombre dans la langue affichée : « 1 250,5 » en français, « 1,250.5 » en anglais.
 * `pure: false` : le texte doit changer avec la langue, même si le nombre reste le même.
 */
@Pipe({ name: 'localNumber', pure: false })
export class LocalNumberPipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);
  private readonly formatters = new Map<string, Intl.NumberFormat>();

  transform(value: number | null | undefined, maxDecimals = DEFAULT_MAX_DECIMALS): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return '';
    }
    return this.formatterFor(maxDecimals).format(value);
  }

  private formatterFor(maxDecimals: number): Intl.NumberFormat {
    const locale = localeOf(this.transloco.activeLang());
    const key = `${locale} ${maxDecimals}`;
    let formatter = this.formatters.get(key);
    if (!formatter) {
      formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: maxDecimals });
      this.formatters.set(key, formatter);
    }
    return formatter;
  }
}
