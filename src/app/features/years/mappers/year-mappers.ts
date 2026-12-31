import { toPage } from '@core/http/mappers/page-mapper';
import {
  readBoolean,
  readItem,
  readList,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { YEAR_RESULTS } from '@core/progressions/models/progression';
import { ResultCount } from '../models/result-count';
import {
  BlockingStudent,
  ClosingCheck,
  MissingEnrolment,
  PreparationCheck,
  PreparationResult,
  UnpublishedEvaluation,
} from '../models/transition';

const readResult = readOneOf(YEAR_RESULTS);

export function toResultCounts(value: unknown): readonly ResultCount[] {
  return readList(value, (one) => {
    const item = readItem(one);
    return {
      promotionId: readNumber(item, 'promotionId'),
      promotionName: readString(item, 'promotionName'),
      className: readString(item, 'className'),
      result: readResult(item, 'result'),
      count: readNumber(item, 'count'),
    };
  });
}

export function toClosingCheck(value: unknown): ClosingCheck {
  const item = readItem(value);
  return {
    possible: readBoolean(item, 'possible'),
    undecided: readNumber(item, 'undecided'),
    toConfirm: readNumber(item, 'toConfirm'),
    unfinishedSessions: readNumber(item, 'unfinishedSessions'),
    students: toPage(toBlockingStudent)(item['students']),
    evaluations: readList(item['evaluations'], toUnpublishedEvaluation),
  };
}

export function toPreparationCheck(value: unknown): PreparationCheck {
  const item = readItem(value);
  return {
    complete: readBoolean(item, 'complete'),
    missing: toPage(toMissingEnrolment)(item['missing']),
  };
}

export function toPreparationResult(value: unknown): PreparationResult {
  const item = readItem(value);
  return {
    placements: readNumber(item, 'placements'),
    enrolments: readNumber(item, 'enrolments'),
  };
}

function toBlockingStudent(value: unknown): BlockingStudent {
  const item = readItem(value);
  return { ...readPlaced(item), reason: readOneOf(['UNDECIDED', 'TO_CONFIRM'])(item, 'reason') };
}

function toMissingEnrolment(value: unknown): MissingEnrolment {
  const item = readItem(value);
  return {
    ...readPlaced(item),
    result: readResult(item, 'result'),
    missing: readOneOf(['PLACEMENT', 'ENROLMENT'])(item, 'missing'),
  };
}

function readPlaced(item: ReturnType<typeof readItem>) {
  return {
    personId: readNumber(item, 'personId'),
    ...readName(item),
    promotionName: readString(item, 'promotionName'),
    className: readString(item, 'className'),
  };
}

function toUnpublishedEvaluation(value: unknown): UnpublishedEvaluation {
  const item = readItem(value);
  return {
    evaluationId: readNumber(item, 'evaluationId'),
    name: readString(item, 'name'),
    promotionName: readString(item, 'promotionName'),
    className: readString(item, 'className'),
    unitNumber: readString(item, 'unitNumber'),
    sessionName: readOptional(item, 'sessionName', readString),
  };
}
