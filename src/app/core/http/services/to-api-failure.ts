import { HttpErrorResponse } from '@angular/common/http';
import { ApiFailure, ApiFailureDetail, ApiFailureKey, TimeConflict } from '../models/api-failure';
import { readItem, readList, readNumber, readOptional, readString } from './response-reader';

/** Traduit n'importe quelle erreur d'un appel en `ApiFailure`. Le seul endroit de l'app qui le fait. */
export function toApiFailure(error: unknown): ApiFailure {
  if (!(error instanceof HttpErrorResponse)) {
    return withoutAnswer('errors.unexpected');
  }
  if (error.status === 0) {
    return withoutAnswer(isTimeout(error) ? 'errors.timeout' : 'errors.offline');
  }
  try {
    return readErrorResponse(error.error);
  } catch {
    // Pas une erreur écrite par notre API : par exemple une page HTML d'un serveur intermédiaire.
    return withoutAnswer('errors.unexpected');
  }
}

export function isTimeout(error: HttpErrorResponse): boolean {
  return error.error instanceof DOMException && error.error.name === 'TimeoutError';
}

function withoutAnswer(fallbackKey: ApiFailureKey): ApiFailure {
  return { code: null, message: null, fallbackKey, requirement: null, details: [] };
}

function readErrorResponse(body: unknown): ApiFailure {
  const item = readItem(body);
  return {
    code: readString(item, 'code'),
    message: readString(item, 'message'),
    fallbackKey: 'errors.unexpected',
    requirement: readOptional(item, 'requirement', readString),
    details: readOptional(item, 'details', (one, field) => readList(one[field], readDetail)) ?? [],
  };
}

function readDetail(value: unknown): ApiFailureDetail {
  const item = readItem(value);
  const overlap = readOptional(item, 'overlap', (one, field) => readConflict(one[field]));
  return {
    field: readOptional(item, 'field', readString),
    line: readOptional(item, 'line', readNumber),
    code: readOptional(item, 'code', readString),
    message: readString(item, 'message'),
    ...(overlap ? { overlap } : {}),
  };
}

function readConflict(value: unknown): TimeConflict {
  const item = readItem(value);
  return {
    otherActivity: readString(item, 'otherActivity'),
    otherStart: readString(item, 'otherStart'),
    otherEnd: readString(item, 'otherEnd'),
    who: readString(item, 'who'),
  };
}
