import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url';
import { LongList, longList } from '@core/http/services/long-list';
import {
  sessionsPageOf,
  toPresenceRecord,
  toReportTotals,
} from '../mappers/presence-record-mapper';
import { PresenceRecord, PresenceTotals } from '../models/presence-record';

/** Une année a plus de séances qu'une liste ordinaire n'a de lignes : de quoi en lire 1 000. */
const MOST_PAGES = 10;

export interface ReportRequest {
  readonly personId: number;
  readonly yearId: number;
  /** Premier et dernier jour, compris. Absents : toute l'année. */
  readonly from?: string;
  readonly to?: string;
}

/**
 * La présence d'un étudiant (PRS-13). Lui, ses parents et le personnel autorisé lisent la même
 * réponse. L'emploi du temps s'en sert aussi, pour écrire le statut sur chaque séance finie.
 */
@Service()
export class StudentReport {
  private readonly baseUrl = inject(API_BASE_URL);

  /** Seulement les totaux : une ligne suffit, car ils comptent toutes les séances. */
  totalsResource(
    request: () => ReportRequest | undefined,
  ): HttpResourceRef<PresenceTotals | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return (
          asked && { url: this.urlOf(asked), params: { ...paramsOf(asked), page: 0, size: 1 } }
        );
      },
      { parse: toReportTotals },
    );
  }

  /** Les séances finies qui ont un statut. */
  records(request: () => ReportRequest | undefined): LongList<PresenceRecord> {
    const url = () => {
      const asked = request();
      return asked ? this.urlOf(asked) : '';
    };
    const filters = () => {
      const asked = request();
      return asked ? paramsOf(asked) : {};
    };
    return longList(() => request() !== undefined, url, toPresenceRecord, filters, {
      pageOf: sessionsPageOf,
      mostPages: MOST_PAGES,
    });
  }

  private urlOf({ personId }: ReportRequest): string {
    return `${this.baseUrl}/students/${personId}/presence`;
  }
}

function paramsOf({ yearId, from, to }: ReportRequest): Record<string, string | number> {
  return { academicYearId: yearId, ...(from ? { from } : {}), ...(to ? { to } : {}) };
}
