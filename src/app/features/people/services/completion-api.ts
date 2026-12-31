import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { LIST_SIZE } from '@core/http/services/list-params';
import { readItem, readNumber, readOptional } from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { Gap, IncompleteRecord, STUDENT_GAPS } from '../models/incomplete-record';

export interface CompletionRequest {
  readonly missing: Gap;
  readonly page: number;
  /** 1 pour connaître seulement le total. */
  readonly size?: number;
}

function toIncompleteRecord(value: unknown): IncompleteRecord {
  const item = readItem(value);
  return {
    personId: readNumber(item, 'personId'),
    contractId: readOptional(item, 'contractId', readNumber),
    ...readName(item),
  };
}

/** Les dossiers où il manque une valeur. */
@Service()
export class CompletionApi {
  private readonly url = `${inject(API_BASE_URL)}/data-completion`;

  incompleteResource(
    request: () => CompletionRequest | undefined,
  ): HttpResourceRef<Page<IncompleteRecord> | undefined> {
    return httpResource(
      () => {
        const asked = request();
        if (!asked) {
          return undefined;
        }
        const { missing, page, size = LIST_SIZE } = asked;
        const list = STUDENT_GAPS.some((gap) => gap === missing) ? 'students' : 'contracts';
        return { url: `${this.url}/${list}`, params: { missing, page, size } };
      },
      { parse: toPage(toIncompleteRecord) },
    );
  }
}
