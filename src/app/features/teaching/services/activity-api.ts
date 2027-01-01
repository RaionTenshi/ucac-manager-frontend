import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { longList, LongList } from '@core/http/services/long-list';
import {
  toActivity,
  toActivityHours,
  toNumberedHours,
  toParticipants,
} from '../mappers/activity-mapper';
import { Activity, ActivityValues } from '../models/activity';
import { ActivityHours } from '../models/activity-hours';
import { Participant } from '../models/participant';

/** Les activités à montrer. Un filtre `null` ou vide n'est pas envoyé. */
export interface ActivityFilters {
  readonly yearId: number;
  readonly placementId: number | null;
  readonly typeId: number | null;
  readonly query: string;
}

/** Les activités d'une année (PRG-06 à PRG-09). Les `...Resource` s'appellent en créant la page. */
@Service()
export class ActivityApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = `${this.baseUrl}/activities`;

  /** Toutes : pour ranger les retards en premier, il faut les avoir toutes. */
  activities(filters: () => ActivityFilters | undefined): LongList<Activity> {
    return longList(
      () => filters() !== undefined,
      this.url,
      toActivity,
      () => {
        const asked = filters();
        return {
          academicYearId: asked?.yearId ?? 0,
          ...(asked?.placementId ? { placementId: asked.placementId } : {}),
          ...(asked?.typeId ? { typeId: asked.typeId } : {}),
          ...(asked?.query ? { query: asked.query } : {}),
        };
      },
    );
  }

  /** Les heures de toutes les activités d'une année. Demande le droit de voir les heures. */
  yearHours(yearId: () => number | undefined): LongList<readonly [number, ActivityHours]> {
    return longList(
      () => yearId() !== undefined,
      `${this.baseUrl}/hours/activities`,
      toNumberedHours,
      () => ({ academicYearId: yearId() ?? 0 }),
    );
  }

  /** Sans numéro, rien n'est demandé. */
  activityResource(id: () => number | undefined): HttpResourceRef<Activity | undefined> {
    return httpResource(() => this.urlOf(id()), { parse: toActivity });
  }

  hoursResource(id: () => number | undefined): HttpResourceRef<ActivityHours | undefined> {
    return httpResource(() => this.urlOf(id(), '/hours'), { parse: toActivityHours });
  }

  participantsResource(
    id: () => number | undefined,
  ): HttpResourceRef<readonly Participant[] | undefined> {
    return httpResource(() => this.urlOf(id(), '/participants'), { parse: toParticipants });
  }

  create(values: ActivityValues): Observable<Activity> {
    return this.http.post(this.url, values).pipe(map(toActivity));
  }

  update(id: number, values: ActivityValues): Observable<Activity> {
    return this.http.put(`${this.url}/${id}`, values).pipe(map(toActivity));
  }

  /** Pour l'utilisateur, c'est une suppression. La base garde tout (GEN-01). */
  delete(id: number): Observable<Activity> {
    return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toActivity));
  }

  private urlOf(id: number | undefined, rest = ''): string | undefined {
    return id === undefined ? undefined : `${this.url}/${id}${rest}`;
  }
}
