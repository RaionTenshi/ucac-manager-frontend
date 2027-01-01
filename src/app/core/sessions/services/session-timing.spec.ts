import { Session, SessionState } from '../models/session';
import { minutesUntil, nextSessionOf, stateAt } from './session-timing';

const session = (id: number, hour: string, state: SessionState = 'PLANNED') =>
  ({
    id,
    state,
    start: `2027-01-12T${hour}:00:00+01:00`,
    end: `2027-01-12T${hour}:50:00+01:00`,
  }) as Session;
const at = (time: string) => new Date(`2027-01-12T${time}:00+01:00`);

describe('session timing', () => {
  it('should see a session start and end on a page that stays open', () => {
    expect(stateAt(session(1, '08'), at('07:59'))).toBe('PLANNED');
    expect(stateAt(session(1, '08'), at('08:00'))).toBe('RUNNING');
    expect(stateAt(session(1, '08'), at('08:50'))).toBe('HELD');
  });

  it('should keep what the server said of a cancelled, a missed or a finished session', () => {
    expect(stateAt(session(1, '08', 'CANCELLED'), at('08:10'))).toBe('CANCELLED');
    expect(stateAt(session(1, '08', 'NOT_HELD'), at('09:10'))).toBe('NOT_HELD');
    expect(stateAt(session(1, '08', 'HELD'), at('07:00'))).toBe('HELD');
  });

  it('should find the running session first, then the next one, never a cancelled one', () => {
    const day = [session(3, '14'), session(1, '08'), session(2, '10', 'CANCELLED')];
    expect(nextSessionOf(day, at('08:10'))?.id).toBe(1);
    expect(nextSessionOf(day, at('09:00'))?.id).toBe(3);
    expect(nextSessionOf(day, at('18:00'))).toBeNull();
  });

  it('should count the minutes left', () => {
    expect(minutesUntil(session(1, '08').start, at('07:15'))).toBe(45);
    expect(minutesUntil(session(1, '08').start, at('09:15'))).toBe(0);
  });
});
