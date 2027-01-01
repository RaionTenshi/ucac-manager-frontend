import { HttpResourceRef } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { currentYearOf } from '@core/academic-years/services/year-reading';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { valueOf } from '@core/http/services/resource-reading';
import { StudentPath } from '@core/progressions/services/student-path';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { ProgrammeClass } from '../models/programme-class';
import { classesOfPath } from './programme-classes';
import { YearClasses } from './year-classes';

/** Ce que l'adresse de la page demande. Une valeur absente est `undefined`. */
export interface AskedClass {
  readonly placementId: () => number | undefined;
  readonly yearId: () => number | undefined;
  /** L'enfant d'un parent, ou un étudiant ouvert depuis son parcours. */
  readonly studentId: () => number | undefined;
}

/**
 * Quelle classe montrer, et entre lesquelles choisir. Le personnel choisit parmi les classes d'une
 * année ; un étudiant et ses parents, parmi celles qu'il a suivies. À créer avec la page.
 */
export class ClassChoice {
  private readonly structure = inject(SchoolStructure);
  private readonly account = inject(CurrentAccount);
  private readonly paths = inject(StudentPath);

  /** Lire les classes d'une année demande aussi le droit de voir la structure. */
  readonly isStaffView = computed(
    () =>
      this.asked.studentId() === undefined &&
      this.account.has(PERMISSIONS.viewProgrammes) &&
      this.account.has(PERMISSIONS.viewStructure),
  );
  /** L'étudiant dont on lit le parcours. `undefined` pour le personnel. */
  readonly studentId = computed(() => {
    const user = this.account.user();
    const self = user?.situations.includes('STUDENT') ? user.personId : undefined;
    return this.isStaffView() ? undefined : (this.asked.studentId() ?? self);
  });
  readonly isSelf = computed(
    () => this.studentId() !== undefined && this.studentId() === this.account.user()?.personId,
  );

  private readonly yearList = this.structure.yearsResource();
  readonly years = computed(() => valueOf(this.yearList) ?? []);
  readonly yearId = computed(() => {
    const years = this.years();
    return (years.find((one) => one.id === this.asked.yearId()) ?? currentYearOf(years))?.id;
  });
  private readonly yearClasses = new YearClasses(this.isStaffView, this.yearId);
  private readonly path = this.paths.pathResource(this.studentId);

  /** Toutes les lectures, pour montrer un échec et réessayer. */
  readonly resources: readonly HttpResourceRef<unknown>[] = [
    this.yearList,
    this.path,
    ...this.yearClasses.resources,
  ];

  /** `null` pendant la lecture. */
  readonly classes = computed<readonly ProgrammeClass[] | null>(() => {
    if (valueOf(this.yearList) === null) {
      return null;
    }
    return this.isStaffView() ? this.classesOfYear() : this.classesOfStudent();
  });

  /** La classe demandée, ou la première. `null` si elle n'est pas dans la liste. */
  readonly shown = computed<ProgrammeClass | null>(() => {
    const asked = this.asked.placementId();
    const classes = this.classes() ?? [];
    return (
      (asked === undefined ? classes[0] : classes.find((one) => one.placementId === asked)) ?? null
    );
  });

  constructor(private readonly asked: AskedClass) {}

  private classesOfYear(): readonly ProgrammeClass[] | null {
    const year = this.years().find((one) => one.id === this.yearId());
    if (!year) {
      return [];
    }
    return (
      this.yearClasses
        .of(year)
        ?.filter((one) => this.account.can(PERMISSIONS.viewProgrammes, one.target)) ?? null
    );
  }

  private classesOfStudent(): readonly ProgrammeClass[] | null {
    if (this.studentId() === undefined) {
      return [];
    }
    const path = valueOf(this.path);
    return path && classesOfPath(path, this.years());
  }
}
