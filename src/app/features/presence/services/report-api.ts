import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { DayRange } from '@core/calendar/services/calendar-month';
import { API_BASE_URL } from '@core/config/api-base-url';
import { LongList, longList } from '@core/http/services/long-list';
import { toHoursLine, toStudentWeeks, toSummaryLine } from '../mappers/report-mappers';
import { StudentWeeks, SummaryLine } from '../models/presence-summary';
import { HoursLine } from '../models/staff-hours';

/** Une ligne par personne et par activité : de quoi en lire 1 000. */
const MOST_HOUR_PAGES = 10;

export interface SummaryRequest {
  readonly yearId: number;
  /** Absente : toutes les classes que l'utilisateur peut voir. */
  readonly placementId?: number;
  /** `null` : toute l'année. */
  readonly period: DayRange | null;
}

/** Les rapports de présence et d'heures (PRS-13). Le serveur fait tous les calculs. */
@Service()
export class ReportApi {
  private readonly baseUrl = inject(API_BASE_URL);

  summary(
    by: 'STUDENT' | 'CLASS' | 'MODULE',
    request: () => SummaryRequest | undefined,
  ): LongList<SummaryLine> {
    return longList(
      () => request() !== undefined,
      `${this.baseUrl}/presence/summary`,
      toSummaryLine,
      () => ({ by, ...paramsOf(request()) }),
    );
  }

  weeksResource(
    request: () => SummaryRequest | undefined,
  ): HttpResourceRef<readonly StudentWeeks[] | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked && { url: `${this.baseUrl}/presence/weeks`, params: paramsOf(asked) };
      },
      { parse: toStudentWeeks },
    );
  }

  /** Les heures du personnel que l'utilisateur peut voir. */
  staffHours(period: () => DayRange | undefined): LongList<HoursLine> {
    return this.hours('staff/hours', period);
  }

  /** Mes heures. Vide pour une personne sans contrat aujourd'hui. */
  ownHours(period: () => DayRange | undefined): LongList<HoursLine> {
    return this.hours('me/hours', period);
  }

  private hours(path: string, period: () => DayRange | undefined): LongList<HoursLine> {
    return longList(
      () => period() !== undefined,
      `${this.baseUrl}/${path}`,
      toHoursLine,
      () => ({ ...period() }),
      { mostPages: MOST_HOUR_PAGES },
    );
  }
}

function paramsOf(request: SummaryRequest | undefined): Record<string, string | number> {
  if (!request) {
    return {};
  }
  const { yearId, placementId, period } = request;
  return {
    academicYearId: yearId,
    ...(placementId === undefined ? {} : { placementId }),
    ...(period ?? {}),
  };
}
