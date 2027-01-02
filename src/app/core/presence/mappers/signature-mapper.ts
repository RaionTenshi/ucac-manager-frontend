import {
  readBoolean,
  readItem,
  readList,
  readMoment,
  readNumber,
  readString,
} from '@core/http/services/response-reader';
import { SignatureToSign } from '../models/signature-to-sign';

export function toSignaturesToSign(value: unknown): readonly SignatureToSign[] {
  return readList(value, (one) => {
    const item = readItem(one);
    return {
      id: readNumber(item, 'id'),
      sessionId: readNumber(item, 'sessionId'),
      activityName: readString(item, 'activityName'),
      number: readNumber(item, 'number'),
      closesAt: readMoment(item, 'closesAt'),
      positionRequired: readBoolean(item, 'positionRequired'),
      signed: readBoolean(item, 'signed'),
    };
  });
}
