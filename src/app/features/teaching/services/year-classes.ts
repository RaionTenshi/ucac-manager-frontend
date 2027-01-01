import { HttpResourceRef } from '@angular/common/http';
import { inject } from '@angular/core';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { valueOf } from '@core/http/services/resource-reading';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { ProgrammeClass } from '../models/programme-class';
import { classesOfYear } from './programme-classes';

/** Lit toutes les classes d'une année. À créer avec la page. Demande le droit de voir la structure. */
export class YearClasses {
  private readonly structure = inject(SchoolStructure);
  private readonly placements = this.structure.yearPlacementsResource(() =>
    this.needed() ? this.yearId() : undefined,
  );
  private readonly schoolClasses = this.structure.everyClass(() => this.needed());
  private readonly promotions = this.structure.everyPromotion(() => this.needed());

  readonly resources: readonly HttpResourceRef<unknown>[] = [
    this.placements,
    ...this.schoolClasses.resources,
    ...this.promotions.resources,
  ];

  constructor(
    private readonly needed: () => boolean,
    private readonly yearId: () => number | undefined,
  ) {}

  /** `null` pendant la lecture. */
  of(year: AcademicYear): readonly ProgrammeClass[] | null {
    const placements = valueOf(this.placements);
    const [schoolClasses, promotions] = [this.schoolClasses.items(), this.promotions.items()];
    return placements && schoolClasses && promotions
      ? classesOfYear(year, placements, schoolClasses, promotions)
      : null;
  }
}
