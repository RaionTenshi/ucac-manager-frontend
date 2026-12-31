import { AcademicYear, AcademicYearState } from '@core/academic-years/models/academic-year';
import {
  leavesGap,
  nextPlanned,
  nextStep,
  overlappingYear,
  startObstacle,
  suggestedDates,
  YearStepKind,
} from './year-rules';

function year(startYear: number, state: AcademicYearState): AcademicYear {
  return {
    id: startYear,
    startDate: `${startYear}-09-01`,
    endDate: `${startYear + 1}-08-31`,
    state,
    name: `${startYear}-${startYear + 1}`,
    startYear,
  };
}

const closed = year(2025, 'CLOSED');
const open = year(2026, 'OPEN');
const planned = year(2027, 'PLANNED');
const everything = () => true;

describe('nextStep', () => {
  const step = (years: AcademicYear[], undecided: number | null, canDo = everything) =>
    nextStep({ years, undecided, canDo })?.kind ?? null;

  it('should follow the calendar of the school', () => {
    expect(step([], null)).toBe('create');
    expect(step([closed, open], 12)).toBe('decide');
    expect(step([closed, open], 0)).toBe('create');
    expect(step([closed, open, planned], 0)).toBe('close');
    expect(step([closed, planned], null)).toBe('start');
    expect(step([closed], null)).toBe('create');
  });

  it('should only offer what the user may do', () => {
    const only = (kind: YearStepKind) => (one: YearStepKind) => one === kind;
    expect(nextStep({ years: [open], undecided: 3, canDo: only('create') })?.kind).toBe('create');
    expect(nextStep({ years: [open], undecided: 3, canDo: only('close') })).toBeNull();
    expect(nextStep({ years: [open], undecided: null, canDo: only('close') })?.kind).toBe('close');
  });
});

describe('startObstacle', () => {
  it('should wait for the closing of the year before', () => {
    expect(startObstacle(planned, [open, planned])).toBe('previousOpen');
    expect(startObstacle(planned, [year(2026, 'CLOSED'), planned])).toBeNull();
    expect(startObstacle(planned, [planned])).toBeNull();
  });

  it('should refuse a forgotten year, a closed one, and one older than an opened year', () => {
    expect(startObstacle(planned, [closed, planned])).toBe('skipped');
    expect(startObstacle(closed, [closed])).toBe('closed');
    expect(startObstacle(year(2024, 'PLANNED'), [closed])).toBe('laterOpened');
  });

  it('should still complete the open year', () => {
    expect(startObstacle(open, [closed, open])).toBeNull();
  });
});

describe('dates of a year', () => {
  it('should find the planned year that follows, and a hole before it', () => {
    expect(nextPlanned([year(2028, 'PLANNED'), planned, open])).toBe(planned);
    expect(leavesGap(open, [open, planned])).toBe(false);
    expect(leavesGap(open, [open])).toBe(false);
    expect(leavesGap(open, [open, year(2028, 'PLANNED')])).toBe(true);
  });

  it('should suggest the same days one year later', () => {
    expect(suggestedDates([open, closed])).toEqual({
      startDate: '2027-09-01',
      endDate: '2028-08-31',
    });
    expect(suggestedDates([{ ...open, endDate: '2028-02-29' }]).endDate).toBe('2029-02-28');
    expect(suggestedDates([])).toEqual({ startDate: '', endDate: '' });
  });

  it('should notice one shared day', () => {
    expect(overlappingYear({ startDate: '2027-08-31', endDate: '2028-08-31' }, [open])).toBe(open);
    expect(overlappingYear({ startDate: '2027-09-01', endDate: '2028-08-31' }, [open])).toBeNull();
  });
});
