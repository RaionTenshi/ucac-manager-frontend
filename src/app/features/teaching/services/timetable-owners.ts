import { HttpResourceRef } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { currentYearOf } from '@core/academic-years/services/year-reading';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { valueOf } from '@core/http/services/resource-reading';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { TimetableOwner } from './timetable-address';
import { TimetableApi } from './timetable-api';
import { YearClasses } from './year-classes';

/** Ce que l'adresse demande. */
export interface AskedTimetable {
  readonly owner: () => TimetableOwner | null;
  readonly studentId: () => number | undefined;
  /** Le jour montré : il dit dans quelle année chercher les classes. */
  readonly day: () => string;
}

/** De qui montrer l'emploi du temps, et entre lesquels choisir. À créer avec la page. */
export class TimetableOwners {
  private readonly account = inject(CurrentAccount);
  private readonly structure = inject(SchoolStructure);
  private readonly api = inject(TimetableApi);

  private readonly situations = computed(() => this.account.user()?.situations ?? []);
  /** Un étudiant ou un membre du personnel a un emploi du temps à lui. */
  readonly hasOwn = computed(
    () => this.situations().includes('STUDENT') || this.situations().includes('STAFF'),
  );
  readonly canBrowse = computed(() => this.account.has(PERMISSIONS.viewTimetables));
  private readonly canReadStructure = computed(
    () => this.canBrowse() && this.account.has(PERMISSIONS.viewStructure),
  );

  private readonly childList = this.api.childrenResource(() =>
    this.situations().includes('PARENT'),
  );
  readonly children = computed(() => valueOf(this.childList) ?? []);

  private readonly yearList = this.structure.yearsResource();
  private readonly years = computed(() => valueOf(this.yearList) ?? []);
  /** L'année du jour montré. */
  readonly year = computed(() => this.yearOf(this.asked.day()));
  private readonly yearClasses = new YearClasses(this.canReadStructure, () => this.year()?.id);
  private readonly departmentList = this.structure.departmentsResource(this.canReadStructure);
  private readonly siteList = this.structure.sitesResource(this.canReadStructure);

  readonly resources: readonly HttpResourceRef<unknown>[] = [
    this.childList,
    this.yearList,
    ...this.yearClasses.resources,
    this.departmentList,
    this.siteList,
  ];

  readonly classes = computed(() => {
    const year = this.year();
    return ((year && this.yearClasses.of(year)) ?? []).filter((one) =>
      this.account.can(PERMISSIONS.viewTimetables, one.target),
    );
  });
  readonly departments = computed(() =>
    (valueOf(this.departmentList)?.items ?? []).filter((one) =>
      this.account.can(PERMISSIONS.viewTimetables, { departmentId: one.id }),
    ),
  );
  readonly sites = computed(() =>
    (valueOf(this.siteList)?.items ?? []).filter((one) =>
      this.account.can(PERMISSIONS.viewTimetables, { siteId: one.id }),
    ),
  );

  /** `null` tant qu'on ne sait pas : les enfants d'un parent ne sont pas encore lus. */
  readonly shown = computed<TimetableOwner | null>(() => {
    const studentId = this.asked.studentId();
    if (studentId !== undefined) {
      return { kind: 'student', id: studentId };
    }
    const asked = this.asked.owner();
    if (asked && (asked.kind === 'me' || this.canBrowse())) {
      return asked;
    }
    if (this.hasOwn()) {
      return { kind: 'me' };
    }
    if (this.canBrowse()) {
      return { kind: 'all' };
    }
    const child = this.children()[0];
    return child ? { kind: 'student', id: child.personId } : null;
  });
  /** Aucun emploi du temps à montrer : un parent sans enfant inscrit, ou un compte sans rôle. */
  readonly nobody = computed(
    () =>
      this.shown() === null &&
      (!this.situations().includes('PARENT') || valueOf(this.childList) !== null),
  );
  /** Une personne, et non une classe ou un site. */
  readonly isPerson = computed(() => ['me', 'student'].includes(this.shown()?.kind ?? ''));

  /**
   * Les classes à comparer, une par couloir. `null` si l'on ne peut pas comparer : deux départements
   * peuvent avoir chacun une classe « X1 », et une séance ne dit pas son département.
   */
  readonly laneClasses = computed<readonly string[] | null>(() => {
    const shown = this.shown();
    if (shown?.kind === 'department') {
      return this.classes()
        .filter((one) => one.target.departmentId === shown.id)
        .map((one) => one.className);
    }
    const isShared = shown?.kind === 'all' || shown?.kind === 'site';
    return isShared && this.departments().length === 1
      ? this.classes().map((one) => one.className)
      : null;
  });

  /**
   * L'étudiant dont on peut aussi lire la présence : soi-même, son enfant, ou n'importe lequel avec
   * le droit. Pour les autres, on ne la demande pas : le serveur la refuserait.
   */
  readonly presenceOf = computed<number | null>(() => {
    const [shown, user] = [this.shown(), this.account.user()];
    if (shown?.kind === 'me') {
      return user && this.situations().includes('STUDENT') ? user.personId : null;
    }
    if (shown?.kind !== 'student') {
      return null;
    }
    const isOwn =
      shown.id === user?.personId || this.children().some((one) => one.personId === shown.id);
    return isOwn || this.account.has(PERMISSIONS.viewPresence) ? shown.id : null;
  });

  constructor(private readonly asked: AskedTimetable) {}

  /** Une classe n'existe que dans son année. */
  isSameYear(day: string, other: string): boolean {
    return this.yearOf(day)?.id === this.yearOf(other)?.id;
  }

  private yearOf(day: string) {
    const years = this.years();
    return years.find((one) => one.startDate <= day && day <= one.endDate) ?? currentYearOf(years);
  }
}
