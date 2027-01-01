import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url';
import { readItem, readList, readNumber, readString } from '@core/http/services/response-reader';
import { toChildren } from '@core/people/mappers/child-mapper';
import { Child } from '@core/people/models/child';
import { toSessions } from '@core/sessions/mappers/session-mapper';
import { Session } from '@core/sessions/models/session';
import { SessionOverlap } from '../models/session-overlap';
import { TimetableOwner } from './timetable-address';

/** Un emploi du temps, du premier au dernier jour compris. 92 jours au plus. */
export interface TimetableRequest {
  readonly owner: TimetableOwner;
  readonly from: string;
  readonly to: string;
}

const FILTERS = { class: 'placementId', department: 'departmentId', site: 'siteId' } as const;

const toOverlaps = (response: unknown): readonly SessionOverlap[] =>
  readList(response, (one) => {
    const item = readItem(one);
    return {
      sessionId: readNumber(item, 'sessionId'),
      otherActivity: readString(item, 'otherActivity'),
      otherStart: readString(item, 'otherStart'),
      otherEnd: readString(item, 'otherEnd'),
      who: readString(item, 'who'),
    };
  });

/** Les emplois du temps (PRG-15). Tout s'appelle en créant la page. */
@Service()
export class TimetableApi {
  private readonly baseUrl = inject(API_BASE_URL);

  timetableResource(
    request: () => TimetableRequest | undefined,
  ): HttpResourceRef<readonly Session[] | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked && this.requestOf(asked);
      },
      { parse: toSessions },
    );
  }

  /** Les chevauchements d'une classe, d'un département, d'un site ou de tout. */
  overlapsResource(
    request: () => TimetableRequest | undefined,
  ): HttpResourceRef<readonly SessionOverlap[] | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked && { url: `${this.baseUrl}/timetable/overlaps`, params: this.paramsOf(asked) };
      },
      { parse: toOverlaps },
    );
  }

  childrenResource(needed: () => boolean): HttpResourceRef<readonly Child[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/me/children` : undefined), {
      parse: toChildren,
    });
  }

  private requestOf(asked: TimetableRequest) {
    const { owner } = asked;
    const path =
      owner.kind === 'me'
        ? 'me/timetable'
        : owner.kind === 'student'
          ? `students/${owner.id}/timetable`
          : 'timetable';
    return { url: `${this.baseUrl}/${path}`, params: this.paramsOf(asked) };
  }

  private paramsOf({ owner, from, to }: TimetableRequest): Record<string, string | number> {
    return 'id' in owner && owner.kind !== 'student'
      ? { [FILTERS[owner.kind]]: owner.id, from, to }
      : { from, to };
  }
}
