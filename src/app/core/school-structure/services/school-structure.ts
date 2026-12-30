import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { toAcademicYears } from '@core/academic-years/mappers/academic-year-mapper';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { API_BASE_URL } from '@core/config/api-base-url';
import { PAGE_SIZE, toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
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

  private departmentList(departmentId: number | undefined, list: 'classes' | 'promotions') {
    return departmentId === undefined
      ? undefined
      : this.list(`departments/${departmentId}/${list}`);
  }

  private list(path: string) {
    return { url: `${this.baseUrl}/${path}`, params: { size: PAGE_SIZE } };
  }
}
