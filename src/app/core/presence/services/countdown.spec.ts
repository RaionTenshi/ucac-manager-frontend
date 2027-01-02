import { countdownOf, likelyDuration } from './countdown';

describe('countdown', () => {
  const now = new Date('2027-01-12T08:00:00Z');

  it('should show minutes and seconds', () => {
    expect(countdownOf('2027-01-12T08:04:05Z', now, 490)).toEqual({
      text: '4:05',
      percent: 50,
      over: false,
    });
  });

  it('should stop at zero', () => {
    expect(countdownOf('2027-01-12T07:59:00Z', now, 600)).toEqual({
      text: '0:00',
      percent: 0,
      over: true,
    });
  });

  it('should guess the duration in steps of five minutes', () => {
    expect(likelyDuration('2027-01-12T08:08:00Z', now)).toBe(600);
    expect(likelyDuration('2027-01-12T07:00:00Z', now)).toBe(300);
  });
});
