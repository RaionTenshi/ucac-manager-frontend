import { httpResource, HttpResourceRef } from '@angular/common/http';
import { computed, inject, Service, Signal } from '@angular/core';
import { toAcademicYears } from '@core/academic-years/mappers/academic-year-mapper';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { API_BASE_URL } from '@core/config/api-base-url';
import { PAGE_SIZE, toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { valueOf } from '@core/http/services/resource-reading';
import { readList } from '@core/http/services/response-reader';
import {
  toDepartment,
  toPlacement,
  toPromotion,
  toSchoolClass,
  toSite,
} from '../mappers/school-structure-mappers';
import { Department } from '../models/department';
import { Placement } from '../models/placement';
import { Promotion } from '../models/promotion';
import { SchoolClass } from '../models/school-class';
import { Site } from '../models/site';

/** Bien plus que l'école n'en a. Une lecture dont la place reste vide ne part jamais. */
const MOST_DEPARTMENTS = 20;

const toPlacements = (response: unknown) => readList(response, toPlacement);

/**
 * Lit la structure de l'école : plusieurs modules en ont besoin. Seul le module « Structure » la
 * modifie. Les fonctions s'appellent en créant la page. Sans numéro, rien n'est demandé.
 */
@Service()
export class SchoolStructure {
  private readonly baseUrl = inject(API_BASE_URL);

  yearsResource(): HttpResourceRef<readonly AcademicYear[] | undefined> {
    return httpResource(() => `${this.baseUrl}/academic-years`, { parse: toAcademicYears });
  }

  sitesResource(needed: () => boolean = () => true): HttpResourceRef<Page<Site> | undefined> {
    return httpResource(() => (needed() ? this.list('sites') : undefined), {
      parse: toPage(toSite),
    });
  }

  departmentsResource(
    needed: () => boolean = () => true,
  ): HttpResourceRef<Page<Department> | undefined> {
    return httpResource(() => (needed() ? this.list('departments') : undefined), {
      parse: toPage(toDepartment),
    });
  }

  classesResource(
    departmentId: () => number | undefined,
  ): HttpResourceRef<Page<SchoolClass> | undefined> {
    return httpResource(() => this.departmentList(departmentId(), 'classes'), {
      parse: toPage(toSchoolClass),
    });
  }

  promotionsResource(
    departmentId: () => number | undefined,
  ): HttpResourceRef<Page<Promotion> | undefined> {
    return httpResource(() => this.departmentList(departmentId(), 'promotions'), {
      parse: toPage(toPromotion),
    });
  }

  /** Les promotions de toute l'école. L'API les donne département par département. */
  everyPromotion(needed: () => boolean): { readonly items: Signal<readonly Promotion[] | null> } {
    return this.everywhere(needed, (departmentId) => this.promotionsResource(departmentId));
  }

  /** Les classes de toute l'école. */
  everyClass(needed: () => boolean): { readonly items: Signal<readonly SchoolClass[] | null> } {
    return this.everywhere(needed, (departmentId) => this.classesResource(departmentId));
  }

  /** Quelle promotion est dans quelle classe, pour toute l'école, une année. */
  yearPlacementsResource(
    yearId: () => number | undefined,
  ): HttpResourceRef<readonly Placement[] | undefined> {
    return httpResource(
      () => {
        const id = yearId();
        return id === undefined ? undefined : `${this.baseUrl}/academic-years/${id}/placements`;
      },
      { parse: toPlacements },
    );
  }

  private everywhere<T>(
    needed: () => boolean,
    listOf: (departmentId: () => number | undefined) => HttpResourceRef<Page<T> | undefined>,
  ): { readonly items: Signal<readonly T[] | null> } {
    const departments = this.departmentsResource(needed);
    const lists = Array.from({ length: MOST_DEPARTMENTS }, (_one, place) =>
      listOf(() => valueOf(departments)?.items[place]?.id),
    );
    const items = computed(() => {
      const read = valueOf(departments)?.items.map((_one, place) => valueOf(lists[place] ?? null));
      return read?.every((page) => page !== null) ? read.flatMap((page) => page.items) : null;
    });
    return { items };
  }

  private departmentList(departmentId: number | undefined, list: 'classes' | 'promotions') {
    return departmentId === undefined
      ? undefined
      : this.list(`departments/${departmentId}/${list}`);
  }

  private list(path: string) {
    return { url: `${this.baseUrl}/${path}`, params: { size: PAGE_SIZE } };
  }
}
