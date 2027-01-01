import { AcademicYear, AcademicYearState } from '@core/academic-years/models/academic-year';
import { Departure, Progression } from '@core/progressions/models/progression';
import {
  actionsOf,
  departureLimits,
  levelsOf,
  nextWithoutPath,
  returnLimits,
  yearNameOf,
} from './path-rules';

function line(startYear: number, level: number, changes: Partial<Progression> = {}): Progression {
  return {
    id: startYear,
    personId: 4,
    firstName: 'Amina',
    lastName: 'Abena',
    matricule: null,
    yearId: startYear,
    yearStart: `${startYear}-10-01`,
    yearEnd: `${startYear + 1}-06-30`,
    placementId: 3,
    className: `X${level}`,
    level,
    hasSpecialties: level > 3,
    departmentId: 1,
    promotionId: 1,
    promotionName: 'X2028',
    siteId: 1,
    siteName: 'Douala',
    result: 'ENROLLED',
    toConfirm: false,
    trainingPath: null,
    departures: [],
    ...changes,
  };
}

function year(startYear: number, state: AcademicYearState): AcademicYear {
  return {
    id: startYear,
    startDate: `${startYear}-10-01`,
    endDate: `${startYear + 1}-06-30`,
    state,
    name: '',
    startYear,
  };
}

const gone: Departure = {
  date: '2025-11-10',
  reason: 'Voyage',
  returnDate: null,
  returnReason: null,
};
const TODAY = '2026-12-31';
const YEARS = [year(2025, 'CLOSED'), year(2026, 'OPEN'), year(2027, 'PLANNED')];

describe('levelsOf', () => {
  it('should put a repeated year twice on the same step', () => {
    const levels = levelsOf(
      [line(2025, 1), line(2024, 1, { result: 'REPEATING' }), line(2026, 2)],
      [1, 2, 3].map((level) => ({ level, name: `X${level}` })),
    );
    expect(levels.map((one) => one.name)).toEqual(['X1', 'X2', 'X3']);
    expect(levels[0]?.passages.map((one) => one.again)).toEqual([false, true]);
    expect(levels[2]?.passages).toEqual([]);
  });

  it('should show the time between a departure and a return in a later year', () => {
    const levels = levelsOf(
      [line(2025, 2, { result: 'LEFT', departures: [gone] }), line(2027, 2)],
      null,
    );
    expect(levels).toHaveLength(1);
    expect(levels[0]?.passages[0]?.absences).toEqual([{ start: '2025-11-10', end: '2027-10-01' }]);
  });

  it('should show an absence in the year, but not a corrected mistake', () => {
    const departures = [
      { ...gone, date: '2026-03-02', returnDate: '2026-03-02' },
      { ...gone, returnDate: '2026-01-05' },
    ];
    expect(levelsOf([line(2025, 2, { departures })], null)[0]?.passages[0]?.absences).toEqual([
      { start: '2025-11-10', end: '2026-01-05' },
    ]);
  });
});

describe('actionsOf', () => {
  it('should let an enrolled student leave, and choose a PFI only in X4 and X5', () => {
    expect(actionsOf([line(2026, 1)], YEARS, TODAY)).toMatchObject({
      departure: 'possible',
      comeback: false,
      reenrolmentYears: [],
      trainingPath: false,
    });
    expect(actionsOf([line(2026, 4)], YEARS, TODAY).trainingPath).toBe(true);
  });

  it('should ask to take back a decided result before a departure', () => {
    const actions = actionsOf([line(2026, 1, { result: 'PROMOTED' })], YEARS, TODAY);
    expect(actions.departure).toBe('resultDecided');
  });

  it('should offer a return in the open year, and an enrolment after a past year', () => {
    const now = actionsOf([line(2026, 4, { result: 'LEFT' })], YEARS, TODAY);
    expect(now).toMatchObject({
      departure: null,
      comeback: true,
      reenrolmentYears: [],
      trainingPath: false,
    });
    const before = actionsOf([line(2025, 2, { result: 'LEFT' })], YEARS, TODAY);
    expect(before.comeback).toBe(false);
    expect(before.reenrolmentYears.map((one) => one.id)).toEqual([2026, 2027]);
  });

  it('should offer nothing to a graduate, or without any year', () => {
    const nothing = { departure: null, comeback: false, reenrolmentYears: [], trainingPath: false };
    expect(actionsOf([line(2025, 5, { result: 'GRADUATED' })], YEARS, TODAY)).toMatchObject(
      nothing,
    );
    expect(actionsOf([], [], TODAY)).toMatchObject(nothing);
  });
});

describe('days of an absence', () => {
  it('should keep a departure in the year, after the last return, never in the future', () => {
    expect(departureLimits(line(2026, 1), TODAY)).toEqual({ start: '2026-10-01', end: TODAY });
    const back = line(2026, 1, { departures: [{ ...gone, returnDate: '2026-12-01' }] });
    expect(departureLimits(back, '2027-08-01')).toEqual({ start: '2026-12-01', end: '2027-06-30' });
  });

  it('should accept a return from the day of the departure', () => {
    const left = line(2026, 1, { departures: [{ ...gone, date: '2026-11-10' }] });
    expect(returnLimits(left, TODAY)).toEqual({ start: '2026-11-10', end: TODAY });
  });
});

describe('nextWithoutPath', () => {
  const path = { id: 1, name: 'PFI', specialtyId: 1, specialtyName: 'Info' };
  const lines = [
    line(2026, 4, { personId: 1 }),
    line(2026, 4, { personId: 2 }),
    line(2026, 4, { personId: 3, trainingPath: path }),
    line(2026, 4, { personId: 4, result: 'LEFT' }),
  ];

  it('should follow the order of the list, then start again from the top', () => {
    expect(nextWithoutPath(lines, 1)?.personId).toBe(2);
    expect(nextWithoutPath(lines, 2)?.personId).toBe(1);
  });

  it('should stop when nobody is left', () => {
    expect(nextWithoutPath(lines.slice(1), 2)).toBeNull();
  });
});

it('should name a year with its two years', () => {
  expect(yearNameOf(line(2026, 1))).toBe('2026-2027');
});
