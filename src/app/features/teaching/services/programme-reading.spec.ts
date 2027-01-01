import { ProgrammeUnit } from '../models/programme-unit';
import { TeachingUnit } from '../models/teaching-unit';
import {
  bySemester,
  countCredits,
  moduleTitle,
  semestersOfLevel,
  unitChoices,
} from './programme-reading';

const SEMESTERS = Array.from({ length: 10 }, (_one, place) => ({
  id: place + 1,
  name: `Semestre ${place + 1}`,
}));

function unit(unitId: number, number: string, semesterId: number, credits: number | null = 3) {
  const semester = { id: semesterId, name: `Semestre ${semesterId}` };
  const rest = { code: null, specialties: [], modules: [], outdated: false };
  return { unitId, number, semester, credits, ...rest } satisfies ProgrammeUnit;
}

const inCatalogue = (id: number, number: string): TeachingUnit => ({
  id,
  number,
  code: null,
  prerequisite: null,
  credits: null,
  modules: [],
});

describe('programme reading', () => {
  it('should find the two semesters of a class', () => {
    expect(semestersOfLevel(SEMESTERS, 1).map((one) => one.id)).toEqual([1, 2]);
    expect(semestersOfLevel(SEMESTERS, 5).map((one) => one.id)).toEqual([9, 10]);
    expect(semestersOfLevel(SEMESTERS, 0)).toEqual([]);
    expect(semestersOfLevel(SEMESTERS, 99)).toEqual([]);
  });

  it('should never pass a partial total off as a complete one', () => {
    const items = [{ credits: 4 }, { credits: null }, { credits: 2 }];
    expect(countCredits(items)).toEqual({ known: 6, missing: 1 });
    expect(countCredits([])).toEqual({ known: 0, missing: 0 });
  });

  it('should show both semesters even when empty, and any other one that is used', () => {
    const map = bySemester([unit(1, 'UE 3.1', 3), unit(2, 'UE 6.1', 6)], SEMESTERS, 2);
    expect(map.map((one) => [one.semester.id, one.units.length])).toEqual([
      [3, 1],
      [4, 0],
      [6, 1],
    ]);
  });

  it('should sort the units like a human, with 10 after 9', () => {
    const programme = [unit(1, 'UE 1.10', 1), unit(2, 'UE 1.9', 1), unit(3, 'UE 1.1', 1)];
    expect(bySemester(programme, SEMESTERS, 1)[0]?.units.map((one) => one.unitId)).toEqual([
      3, 2, 1,
    ]);
  });

  it('should suggest the same number first, without the units already there', () => {
    const programme = [unit(1, 'UE 2.1', 3), unit(2, 'UE 1.1', 3)];
    const catalogue = [
      inCatalogue(2, 'UE 1.1'),
      inCatalogue(8, 'UE 1.2'),
      inCatalogue(9, 'UE 2.1'),
    ];
    const ids = (replaced: ProgrammeUnit | null) =>
      unitChoices(catalogue, programme, replaced).map((one) => one.id);
    expect(ids(null)).toEqual([8, 9]);
    expect(ids(programme[0] ?? null)).toEqual([9, 8]);
  });

  it('should fall back to the French title', () => {
    expect(moduleTitle({ title: 'Algèbre', titleEn: 'Algebra' }, 'en')).toBe('Algebra');
    expect(moduleTitle({ title: 'Algèbre', titleEn: null }, 'en')).toBe('Algèbre');
    expect(moduleTitle({ title: 'Algèbre', titleEn: 'Algebra' }, 'fr')).toBe('Algèbre');
  });
});
