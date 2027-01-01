import { HttpResourceRef } from '@angular/common/http';
import { computed, inject, signal } from '@angular/core';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { AccessTarget } from '@core/auth/models/grant';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { PanelState } from '@core/forms/services/panel-state';
import { valueOf } from '@core/http/services/resource-reading';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { Named } from '../models/activity';
import { ActivityBehaviour } from '../models/activity-type';
import { CompanyValues } from '../models/company';
import { ProgrammeClass } from '../models/programme-class';
import { ProgrammeUnit } from '../models/programme-unit';
import { PrositGroup } from '../models/prosit-group';
import { MOST_LINKS } from './activity-limits';
import { ChoiceApi } from './choice-api';
import { ProgrammeApi } from './programme-api';
import { YearClasses } from './year-classes';

/** Ce que la page sait déjà de l'activité. */
export interface ActivityDraft {
  /** Rien n'est lu tant que le formulaire n'est pas ouvert. */
  readonly needed: () => boolean;
  readonly year: () => AcademicYear | null;
  readonly behaviour: () => ActivityBehaviour | null;
}

export interface ClassModules {
  readonly schoolClass: ProgrammeClass;
  readonly units: readonly ProgrammeUnit[];
}

export interface ClassGroups {
  readonly schoolClass: ProgrammeClass;
  readonly groups: readonly PrositGroup[];
}

/**
 * Entre quoi choisir pour créer ou changer une activité. Le module et les groupes dépendent des
 * classes déjà cochées. À créer avec la page.
 */
export class ActivityChoices {
  private readonly structure = inject(SchoolStructure);
  private readonly account = inject(CurrentAccount);
  private readonly programmes = inject(ProgrammeApi);
  private readonly choices = inject(ChoiceApi);

  private readonly chosen = signal<readonly number[]>([]);
  readonly chosenIds = this.chosen.asReadonly();
  private readonly visited = signal<readonly Named[]>([]);
  readonly chosenCompanies = this.visited.asReadonly();
  readonly companyQuery = signal('');
  /** L'ajout d'une entreprise qui manque. */
  readonly adding = new PanelState<true>();

  /** Lire les classes et les sites demande le droit de voir la structure. */
  readonly canReadStructure = computed(() => this.account.has(PERMISSIONS.viewStructure));
  readonly canReadProgrammes = computed(() => this.account.has(PERMISSIONS.viewProgrammes));
  readonly canReadGroups = computed(() => this.account.has(PERMISSIONS.viewGroups));

  private readonly reads = () => this.draft.needed() && this.canReadStructure();
  private readonly siteList = this.structure.sitesResource(this.reads);
  private readonly yearClasses = new YearClasses(this.reads, () => this.draft.year()?.id);
  private readonly programmeLists = this.forEachPlace((placementId) =>
    this.programmes.programmeResource(() =>
      this.canReadProgrammes() && this.draft.behaviour()?.withModule ? placementId() : undefined,
    ),
  );
  private readonly groupLists = this.forEachPlace((placementId) =>
    this.choices.groupsResource(() =>
      this.canReadGroups() && this.draft.behaviour()?.inGroups ? placementId() : undefined,
    ),
  );
  private readonly companyList = this.choices.companiesResource(() =>
    this.draft.needed() && this.draft.behaviour()?.withCompany ? this.companyQuery() : undefined,
  );

  private readonly sectorList = this.choices.sectorsResource(() => this.adding.current() !== null);
  readonly sectors = computed(() => valueOf(this.sectorList));

  readonly resources: readonly HttpResourceRef<unknown>[] = [
    this.siteList,
    ...this.yearClasses.resources,
    ...this.programmeLists,
    ...this.groupLists,
    this.companyList,
    this.sectorList,
  ];

  /** Les classes où l'utilisateur peut planifier, sur un site au moins. `null` pendant la lecture. */
  readonly classes = computed(() => {
    const year = this.draft.year();
    const sites = valueOf(this.siteList)?.items;
    return year && sites
      ? (this.yearClasses
          .of(year)
          ?.filter((one) => sites.some((site) => this.canPlan(one.target, site.id))) ?? null)
      : null;
  });

  readonly chosenClasses = computed(() => {
    const classes = this.classes() ?? [];
    return classes.filter((one) => this.chosen().includes(one.placementId));
  });

  /** Les sites où l'utilisateur peut planifier pour toutes les classes cochées. */
  readonly sites = computed(
    () =>
      valueOf(this.siteList)?.items.filter((site) =>
        this.chosenClasses().every((one) => this.canPlan(one.target, site.id)),
      ) ?? null,
  );

  /** Les modules au programme des classes cochées. `null` pendant la lecture. */
  readonly modules = computed<readonly ClassModules[] | null>(() => {
    const read = this.readEach(this.programmeLists);
    return read && read.map(({ schoolClass, items }) => ({ schoolClass, units: items }));
  });

  readonly groups = computed<readonly ClassGroups[] | null>(() => {
    const read = this.readEach(this.groupLists);
    return read && read.map(({ schoolClass, items }) => ({ schoolClass, groups: items }));
  });

  readonly companies = computed(() => valueOf(this.companyList));

  constructor(private readonly draft: ActivityDraft) {}

  /** Repart de ce que l'activité a déjà, ou de rien. */
  start(placementIds: readonly number[], companies: readonly Named[]): void {
    this.chosen.set(placementIds);
    this.visited.set(companies);
    this.companyQuery.set('');
    this.adding.close();
  }

  toggleClass(placementId: number): void {
    this.chosen.update((ids) => toggled(ids, placementId));
  }

  toggleCompany(company: Named): void {
    this.visited.update((all) =>
      all.some((one) => one.id === company.id)
        ? all.filter((one) => one.id !== company.id)
        : [...all, company],
    );
  }

  addCompany(values: CompanyValues): void {
    void this.adding.run(this.choices.addCompany(values), (company) => {
      if (!this.visited().some((one) => one.id === company.id)) {
        this.toggleCompany(company);
      }
    });
  }

  private canPlan(target: AccessTarget, siteId: number): boolean {
    return this.account.can(PERMISSIONS.planTeaching, { ...target, siteId });
  }

  /** Une lecture par classe possible. Celles dont la place reste vide ne partent jamais. */
  private forEachPlace<T>(
    listOf: (placementId: () => number | undefined) => HttpResourceRef<T | undefined>,
  ): readonly HttpResourceRef<T | undefined>[] {
    return Array.from({ length: MOST_LINKS }, (_one, place) => listOf(() => this.chosen()[place]));
  }

  private readEach<T>(lists: readonly HttpResourceRef<readonly T[] | undefined>[]) {
    const read = this.chosen().flatMap((id, place) => {
      const schoolClass = this.chosenClasses().find((one) => one.placementId === id);
      return schoolClass ? [{ schoolClass, items: valueOf(lists[place] ?? null) }] : [];
    });
    const whole = read.flatMap(({ schoolClass, items }) => (items ? [{ schoolClass, items }] : []));
    // Une classe que l'utilisateur ne voit pas : on ne sait pas tout, donc on ne conclut rien.
    return whole.length === this.chosen().length ? whole : null;
  }
}

function toggled(ids: readonly number[], id: number): readonly number[] {
  return ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id];
}
