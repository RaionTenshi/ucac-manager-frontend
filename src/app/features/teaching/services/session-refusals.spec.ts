import { ApiFailure, ApiFailureDetail } from '@core/http/models/api-failure';
import { daysInTheWay, knownName, refusalsBySession } from './session-refusals';

describe('session refusals', () => {
  const failure = (code: string, details: readonly ApiFailureDetail[]): ApiFailure => ({
    code,
    message: 'Non.',
    fallbackKey: 'errors.unexpected',
    requirement: null,
    details,
  });
  const detail = (field: string, message: string, who?: string): ApiFailureDetail => ({
    field,
    line: null,
    message,
    ...(who === undefined
      ? {}
      : { overlap: { otherActivity: 'Anglais', otherStart: '', otherEnd: '', who } }),
  });

  it('should keep every reason of a session, at its place in the series', () => {
    const refusals = refusalsBySession(
      failure('SESSION_OVERLAP', [
        detail('sessions[2]', 'x', 'X1'),
        detail('sessions[2]', 'x', 'null null'),
        detail('session', 'x', 'X2'),
      ]),
    );
    expect(refusals.get(2)?.map((one) => one.overlap?.who)).toEqual(['X1', '']);
    expect(refusals.get(0)).toHaveLength(1);
    expect(refusalsBySession(null).size).toBe(0);
  });

  it('should name the person without a contract', () => {
    const one = failure('HOST_WITHOUT_CONTRACT', [detail('sessions[0]', 'Paul Essomba')]);
    expect(refusalsBySession(one).get(0)).toEqual([{ overlap: null, person: 'Paul Essomba' }]);
    expect(knownName('null')).toBe('');
  });

  it('should only list the days that prevent a deletion', () => {
    const details = [detail('sessions', '2027-01-12T23:30:00Z'), detail('sessions', '?')];
    expect(daysInTheWay(failure('ACTIVITY_HAS_SESSIONS_TO_COME', details))).toEqual(['2027-01-13']);
    expect(daysInTheWay(failure('ACTIVITY_ARCHIVED', details))).toEqual([]);
  });
});
