import { inject, Service } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { PresenceTotals } from '@core/presence/models/presence-record';
import { localeOf } from '@shared/models/language';

/** Écrit un taux et des heures dans la langue affichée. */
@Service()
export class RateText {
  private readonly transloco = inject(TranslocoService);

  /** « 83 % ». Un taux inconnu s'écrit « — », jamais « 0 % ». */
  rate(totals: PresenceTotals | null, decimals = 0): string {
    return totals?.rate === null || totals === null
      ? '—'
      : this.text('presence.report.percent', { rate: this.number(totals.rate, decimals) });
  }

  /** « 42 h comptées sur 50 h · absences : 3 · justifiées : 1 » */
  detail(totals: PresenceTotals): string {
    return this.text('presence.report.detail', {
      counted: this.number(totals.countedHours, 2),
      total: this.number(totals.sessionHours, 2),
      absent: totals.absent,
      justified: totals.justified,
    });
  }

  text(key: string, params: Record<string, string | number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }

  private number(value: number, maximumFractionDigits: number): string {
    return value.toLocaleString(localeOf(this.transloco.activeLang()), { maximumFractionDigits });
  }
}
