import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toActivityType, toActivityTypes } from '../mappers/activity-type-mapper';
import { ActivityType, ActivityTypeValues } from '../models/activity-type';

/** Les types d'activité, que l'école peut compléter (PRG-05). */
@Service()
export class ActivityTypeApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/activity-types`;

  /** À appeler en créant la page. */
  typesResource(): HttpResourceRef<readonly ActivityType[] | undefined> {
    return httpResource(() => this.url, { parse: toActivityTypes });
  }

  create(values: ActivityTypeValues): Observable<ActivityType> {
    return this.http.post(this.url, values).pipe(map(toActivityType));
  }

  update(id: number, values: ActivityTypeValues): Observable<ActivityType> {
    return this.http.put(`${this.url}/${id}`, values).pipe(map(toActivityType));
  }

  /** Pour l'utilisateur, c'est une suppression. La base garde tout (GEN-01). */
  delete(id: number): Observable<ActivityType> {
    return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toActivityType));
  }
}
