import { OwnSignature } from '../models/own-presence';
import { signatureStateOf } from './signature-state';

describe('signatureStateOf', () => {
  const signature = (changes: Partial<OwnSignature>): OwnSignature => ({
    number: 1,
    hours: 3,
    opened: true,
    status: 'ABSENT',
    signedAt: null,
    positionChecked: false,
    ...changes,
  });

  it('should tell a missed signature from one that is still open or to come', () => {
    expect(signatureStateOf(signature({ status: 'PRESENT' }), true)).toBe('signed');
    expect(signatureStateOf(signature({}), true)).toBe('open');
    expect(signatureStateOf(signature({}), false)).toBe('missed');
    expect(signatureStateOf(signature({ opened: false, status: null }), false)).toBe('later');
  });

  it('should never say that a student missed a signature before they joined', () => {
    expect(signatureStateOf(signature({ status: null }), false)).toBe('notEnrolled');
  });
});
