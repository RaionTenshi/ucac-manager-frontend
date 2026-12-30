import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { LongList, longList } from '@core/http/services/long-list';
import {
  readItem,
  readList,
  readNumber,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { toLabelled } from '../mappers/person-mapper';
import { Expertise, ExpertiseValues } from '../models/expertise';
import { Labelled } from '../models/labelled';

const toLabelledList = (response: unknown) => readList(response, toLabelled);

function toExpertise(value: unknown): Expertise {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    label: readString(item, 'label'),
    detail: readOptional(item, 'detail', readString),
  };
}

/** Les diplômes et les domaines d'expertise. Une liste envoyée remplace toujours toute l'ancienne. */
@Service()
export class SkillApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  qualificationsResource(needed: () => boolean): HttpResourceRef<readonly Labelled[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/qualifications` : undefined), {
      parse: toLabelledList,
    });
  }

  expertiseAreas(needed: () => boolean): LongList<Labelled> {
    return longList(needed, `${this.baseUrl}/expertise-areas`, toLabelled);
  }

  personQualificationsResource(
    personId: () => number | undefined,
  ): HttpResourceRef<readonly Labelled[] | undefined> {
    return httpResource(() => this.personUrl(personId(), 'qualifications'), {
      parse: toLabelledList,
    });
  }

  personExpertiseResource(
    personId: () => number | undefined,
  ): HttpResourceRef<readonly Expertise[] | undefined> {
    return httpResource(() => this.personUrl(personId(), 'expertise-areas'), {
      parse: (response) => readList(response, toExpertise),
    });
  }

  saveQualifications(personId: number, qualificationIds: readonly number[]): Observable<void> {
    return this.http
      .put(`${this.baseUrl}/persons/${personId}/qualifications`, { qualificationIds })
      .pipe(map(() => undefined));
  }

  saveExpertise(personId: number, areas: readonly ExpertiseValues[]): Observable<void> {
    return this.http
      .put(`${this.baseUrl}/persons/${personId}/expertise-areas`, { areas })
      .pipe(map(() => undefined));
  }

  private personUrl(personId: number | undefined, list: string): string | undefined {
    return personId === undefined ? undefined : `${this.baseUrl}/persons/${personId}/${list}`;
  }
}
