import { InvalidResponseError } from '@core/http/services/response-reader';
import { toActivityType } from './activity-type-mapper';
import { toCourseModule, toTeachingUnit } from './catalogue-mapper';
import { toProgramme } from './programme-mapper';

const MODULE = { id: 4, title: 'Algèbre', titleEn: null, credits: null, archived: false };
const UNIT = {
  unitId: 7,
  number: 'UE 1.1',
  code: null,
  credits: null,
  semesterId: 1,
  semesterName: 'Semestre 1',
  specialties: [{ id: 2, name: 'Informatique' }],
  lines: [{ id: 90, moduleId: 4, title: 'Algèbre', titleEn: 'Algebra', credits: 3 }],
  archived: true,
};

describe('teaching mappers', () => {
  it('should keep unknown credits unknown, never 0', () => {
    expect(toCourseModule(MODULE).credits).toBeNull();
    const unit = { id: 1, number: 'UE 1.1', code: null, prerequisite: null, credits: null };
    expect(toTeachingUnit({ ...unit, modules: [MODULE] }).credits).toBeNull();
  });

  it('should tell the module of the catalogue from its line in the programme', () => {
    const [unit] = toProgramme([UNIT]);
    expect(unit?.modules[0]).toMatchObject({ id: 4, lineId: 90 });
    expect(unit).toMatchObject({ outdated: true, semester: { id: 1, name: 'Semestre 1' } });
  });

  it('should read what a type needs, and refuse an unknown way to sign', () => {
    const behaviour = {
      withModule: true,
      inGroups: false,
      withCompany: false,
      withCost: false,
      grantedBudgetRequired: false,
      presenceMode: 'TEACHER',
    };
    const type = { id: 1, name: 'Cours', defence: false, archived: false, behaviour };
    expect(toActivityType(type).behaviour).toEqual(behaviour);
    expect(() =>
      toActivityType({ ...type, behaviour: { ...behaviour, presenceMode: 'QR' } }),
    ).toThrow(InvalidResponseError);
  });

  it('should refuse a programme that does not say whether a unit is still in force', () => {
    expect(() => toProgramme([{ ...UNIT, archived: undefined }])).toThrow(InvalidResponseError);
  });
});
