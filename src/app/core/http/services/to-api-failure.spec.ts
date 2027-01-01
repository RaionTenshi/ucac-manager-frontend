import { HttpErrorResponse } from '@angular/common/http';
import { toApiFailure } from './to-api-failure';

describe('toApiFailure', () => {
  it('should keep what our API says', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: {
        code: 'ITEM_IN_USE',
        message: 'Cet élément est encore utilisé.',
        requirement: 'STR-02',
        details: [
          { field: 'class', message: 'X1' },
          { line: 3, code: 'WRONG_SEX', message: 'Autre' },
        ],
        timestamp: '2026-12-30T10:00:00Z',
      },
    });
    expect(toApiFailure(error)).toEqual({
      code: 'ITEM_IN_USE',
      message: 'Cet élément est encore utilisé.',
      fallbackKey: 'errors.unexpected',
      requirement: 'STR-02',
      details: [
        { field: 'class', line: null, code: null, message: 'X1' },
        { field: null, line: 3, code: 'WRONG_SEX', message: 'Autre' },
      ],
    });
  });

  it('should keep what is already planned at that time', () => {
    const overlap = {
      otherActivity: 'Anglais',
      otherStart: '2027-01-12T08:00:00+01:00',
      otherEnd: '2027-01-12T10:00:00+01:00',
      who: 'X1',
    };
    const details = [{ field: 'sessions[3]', message: 'Anglais, X1', overlap }];
    const error = new HttpErrorResponse({
      status: 409,
      error: { code: 'SESSION_OVERLAP', message: 'Déjà pris.', details },
    });
    expect(toApiFailure(error).details[0]?.overlap).toEqual(overlap);
  });

  it('should accept an answer without rule or details', () => {
    const error = new HttpErrorResponse({
      status: 403,
      error: { code: 'ACCESS_DENIED', message: 'Refusé.' },
    });
    expect(toApiFailure(error)).toMatchObject({ requirement: null, details: [] });
  });

  it('should tell a lost network from a server that is too slow', () => {
    const lost = new HttpErrorResponse({ status: 0, error: new TypeError('Failed to fetch') });
    const slow = new HttpErrorResponse({
      status: 0,
      error: new DOMException('signal timed out', 'TimeoutError'),
    });
    expect(toApiFailure(lost).fallbackKey).toBe('errors.offline');
    expect(toApiFailure(slow).fallbackKey).toBe('errors.timeout');
  });

  it('should never show an answer that is not ours, or a technical error', () => {
    const page = new HttpErrorResponse({ status: 502, error: '<html>Bad gateway</html>' });
    for (const error of [page, new Error('stack'), undefined]) {
      expect(toApiFailure(error)).toMatchObject({
        code: null,
        message: null,
        fallbackKey: 'errors.unexpected',
      });
    }
  });
});
