import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { currentYearOf } from '@core/academic-years/services/year-reading';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { toRouteId } from '@core/routing/route-id';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { NameForm } from '../../components/organisms/name-form/name-form';
import { SchoolTree } from '../../components/organisms/school-tree/school-tree';
import { SiteForm } from '../../components/organisms/site-form/site-form';
import { SiteValues } from '@core/school-structure/models/site';
import { occupantsOf } from '../../services/class-occupants';
import { DepartmentApi } from '../../services/department-api';
import { SiteApi } from '../../services/site-api';

const LONGEST_DEPARTMENT_NAME = 100;

/** P1 : comment l'école est organisée, et quelle promotion est dans quelle classe. */
@Component({
  selector: 'app-overview',
  imports: [
    Button,
    ContentPage,
    ErrorState,
    FormPanel,
    Icon,
    NameForm,
    SchoolTree,
    SiteForm,
    Skeleton,
    TranslocoPipe,
  ],
  templateUrl: './overview.html',
})
export class Overview {
  private readonly structure = inject(SchoolStructure);
  private readonly siteApi = inject(SiteApi);
  private readonly departmentApi = inject(DepartmentApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly router = inject(Router);

  /** Les branches ouvertes, lues dans l'adresse : `?department=1&site=1`. */
  readonly department = input(undefined, { transform: toRouteId });
  readonly site = input(undefined, { transform: toRouteId });

  private readonly sites = this.structure.sitesResource();
  private readonly departments = this.structure.departmentsResource();
  private readonly years = this.structure.yearsResource();

  /** La branche demandée, ou la première. */
  protected readonly openDepartmentId = computed(() =>
    openedAmong(valueOf(this.departments)?.items, this.department()),
  );
  protected readonly openSiteId = computed(() =>
    openedAmong(valueOf(this.sites)?.items, this.site()),
  );
  private readonly year = computed(() => currentYearOf(valueOf(this.years) ?? []));

  private readonly classes = this.structure.classesResource(this.openDepartmentId);
  private readonly promotions = this.structure.promotionsResource(this.openDepartmentId);
  private readonly buildings = this.structure.buildingsResource(this.openSiteId);
  private readonly placements = this.structure.yearPlacementsResource(() => this.year()?.id);

  private readonly resources = [
    this.sites,
    this.departments,
    this.years,
    this.classes,
    this.promotions,
    this.buildings,
    this.placements,
  ];

  protected readonly failure = computed(() => firstFailureOf(this.resources));
  protected readonly tree = computed(() => {
    const sites = valueOf(this.sites);
    const departments = valueOf(this.departments);
    const loaded = sites && departments && valueOf(this.years);
    return loaded ? { sites, departments, yearName: this.year()?.name ?? null } : null;
  });
  protected readonly occupants = computed(() => {
    const classes = valueOf(this.classes);
    const promotions = valueOf(this.promotions);
    const placements = this.year() ? valueOf(this.placements) : [];
    return classes && promotions && placements
      ? occupantsOf(classes.items, promotions.items, placements)
      : null;
  });
  protected readonly openBuildings = computed(() => valueOf(this.buildings)?.items ?? null);

  protected readonly canCreate = computed(() => this.account.can(PERMISSIONS.createStructure, {}));
  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<'site' | 'department'>();
  protected readonly longestDepartmentName = LONGEST_DEPARTMENT_NAME;

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected openBranch(branch: { department?: number; site?: number }): void {
    void this.router.navigate([], {
      queryParams: branch,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected createSite(values: SiteValues): void {
    void this.panel.run(this.siteApi.createSite(values), (site) => {
      this.confirmation.show('structure.done.siteCreated', { name: site.name });
      this.sites.reload();
    });
  }

  protected createDepartment(name: string): void {
    void this.panel.run(this.departmentApi.createDepartment(name), (department) => {
      this.confirmation.show('structure.done.departmentCreated', { name: department.name });
      this.departments.reload();
    });
  }

  protected reload(): void {
    reloadAll(this.resources);
  }
}

function openedAmong(
  items: readonly { readonly id: number }[] | undefined,
  wanted: number | undefined,
): number | undefined {
  return (items?.find((one) => one.id === wanted) ?? items?.[0])?.id;
}
