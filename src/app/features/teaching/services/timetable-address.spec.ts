import { convertToParamMap } from '@angular/router';
import { ownerText, readTimetableAddress } from './timetable-address';

const read = (params: Record<string, string>) => readTimetableAddress(convertToParamMap(params));

describe('timetable address', () => {
  it('should read whose timetable, which day and which layout', () => {
    expect(read({ of: 'class-15', day: '2027-01-12', layout: 'lanes' })).toEqual({
      owner: { kind: 'class', id: 15 },
      day: '2027-01-12',
      layout: 'lanes',
    });
    expect(read({ of: 'all' }).owner).toEqual({ kind: 'all' });
  });

  it('should ignore what makes no sense', () => {
    const nothing = { owner: null, day: null, layout: 'calendar' };
    expect(read({})).toEqual(nothing);
    expect(read({ of: 'class-x', day: '2027-02-31', layout: 'pie' })).toEqual(nothing);
    for (const of of ['student-4', 'class-1-2', 'class', 'boss-1']) {
      expect(read({ of }).owner).toBeNull();
    }
  });

  it('should write an owner the way it is read', () => {
    expect(ownerText({ kind: 'site', id: 2 })).toBe('site-2');
    expect(ownerText({ kind: 'me' })).toBe('me');
  });
});
