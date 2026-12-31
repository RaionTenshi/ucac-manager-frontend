import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { LIST_SIZE, ListRequest } from '@core/http/services/list-params';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { localeOf } from '@shared/models/language';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TableCell } from '@shared/ui/atoms/table-parts/table-cell';
import { TableRow } from '@shared/ui/atoms/table-parts/table-row';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { Segment } from '@shared/ui/molecules/segmented-bar/segment';
import { SegmentedBar } from '@shared/ui/molecules/segmented-bar/segmented-bar';
import { DataTable } from '@shared/ui/organisms/data-table/data-table';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { PersonCard } from '../../components/molecules/person-card/person-card';
import { CONTRACT_STATES, CONTRACT_TYPES, ContractState } from '../../models/contract';
import { CONTRACT_STATE_LOOKS, CONTRACT_TYPE_KEYS } from '../../models/text-keys';
import { ContractApi } from '../../services/contract-api';
import {
  addressOf,
  DIRECTORY_VIEWS,
  DirectoryFilters,
  DirectoryView,
  filtersFrom,
  Presence,
  PRESENCES,
} from '../../services/directory-filters';
import {
  EVERYONE_COLUMNS,
  personRow,
  STAFF_COLUMNS,
  staffRow,
  STUDENT_COLUMNS,
  studentRow,
} from '../../services/directory-rows';
import { PersonApi } from '../../services/person-api';
import { StudentApi } from '../../services/student-api';

type PartValue = ContractState | 'CURRENT' | 'FORMER';

const VIEW_KEYS: Readonly<Record<DirectoryView, string>> = {
  students: 'people.directory.students',
  staff: 'people.directory.staff',
  everyone: 'people.directory.everyone',
};

const PRESENCE_PARTS: Readonly<Record<Presence, PartValue>> = {
  current: 'CURRENT',
  former: 'FORMER',
};

/** P1 : retrouver une personne. Les filtres sont dans l'adresse, jamais le nom cherché. */
@Component({
  selector: 'app-directory',
  imports: [
    Button,
    ButtonLink,
    ChoiceSwitch,
    ContentPage,
    DataTable,
    EmptyState,
    ErrorState,
    FormField,
    FullNamePipe,
    Icon,
    InitialsAvatar,
    LocalDatePipe,
    LocalNumberPipe,
    Pagination,
    PersonCard,
    RouterLink,
    SearchBox,
    SegmentedBar,
    SelectInput,
    Skeleton,
    StatusChip,
    TableCell,
    TableRow,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './directory.html',
})
export class Directory {
  private readonly studentApi = inject(StudentApi);
  private readonly contractApi = inject(ContractApi);
  private readonly personApi = inject(PersonApi);
  private readonly structure = inject(SchoolStructure);
  private readonly account = inject(CurrentAccount);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly canCreateStudents = computed(() =>
    this.account.has(PERMISSIONS.createStudents),
  );
  protected readonly canCreateStaff = computed(() => this.account.has(PERMISSIONS.createStaff));
  protected readonly canViewStructure = computed(() => this.account.has(PERMISSIONS.viewStructure));
  private readonly views = computed(() => {
    // La liste de tout le monde demande un droit sur toute l'école.
    const seesEveryone =
      this.account.can(PERMISSIONS.viewStudents, {}) || this.account.can(PERMISSIONS.viewStaff, {});
    const allowed: Readonly<Record<DirectoryView, boolean>> = {
      students: this.account.has(PERMISSIONS.viewStudents),
      staff: this.account.has(PERMISSIONS.viewStaff),
      everyone: seesEveryone,
    };
    return DIRECTORY_VIEWS.filter((view) => allowed[view]);
  });

  private readonly address = toSignal(this.route.queryParams, { initialValue: {} });
  protected readonly filters = computed(() => filtersFrom(this.address(), this.views()));
  /** En mémoire seulement : une adresse reste dans l'historique du navigateur. */
  protected readonly query = signal('');

  private readonly students = this.studentApi.studentsResource(() =>
    this.requestFor('students', {
      ...presenceParams(this.filters().presence),
      promotionId: this.filters().promotionId,
    }),
  );
  private readonly staff = this.contractApi.staffResource(() =>
    this.requestFor('staff', {
      contractState: this.filters().contractState,
      contractType: this.filters().contractType,
    }),
  );
  private readonly everyone = this.personApi.peopleResource(() => this.requestFor('everyone', {}));
  private readonly endingContracts = this.contractApi.endingContractsResource(
    () => this.filters().view === 'staff',
  );

  /** Une ligne suffit : seul le total nous intéresse. */
  private readonly formerCount = this.studentApi.studentsResource(() =>
    this.countRequest('former'),
  );
  private readonly currentCount = this.studentApi.studentsResource(() =>
    this.countRequest('current'),
  );
  private readonly staffCounts = CONTRACT_STATES.map((state) => ({
    state,
    page: this.contractApi.staffResource(() =>
      this.filters().view === 'staff'
        ? {
            page: 0,
            size: 1,
            filters: { contractState: state, contractType: this.filters().contractType },
          }
        : undefined,
    ),
  }));

  private readonly departmentPage = this.structure.departmentsResource(
    () => this.filters().view === 'students' && this.canViewStructure(),
  );
  protected readonly departments = computed(() => valueOf(this.departmentPage)?.items ?? []);
  protected readonly departmentId = linkedSignal(() => this.departments()[0]?.id);
  private readonly promotionPage = this.structure.promotionsResource(this.departmentId);
  protected readonly promotions = computed(() => valueOf(this.promotionPage)?.items ?? []);

  private readonly shownResources = computed(() => {
    switch (this.filters().view) {
      case 'students':
        return [this.students];
      case 'staff':
        return [this.staff];
      case 'everyone':
        return [this.everyone];
    }
  });
  protected readonly failure = computed(() => firstFailureOf(this.shownResources()));
  protected readonly list = computed(() => {
    const page = this.currentPage();
    return page && { ...page, pageCount: Math.ceil(page.total / LIST_SIZE) };
  });
  protected readonly ending = computed(() => {
    const items = valueOf(this.endingContracts)?.items ?? [];
    return this.filters().view === 'staff' && items.length > 0 ? items : null;
  });
  protected readonly filtered = computed(() => {
    const { presence, promotionId, contractState, contractType } = this.filters();
    return this.query() !== '' || !!(presence ?? promotionId ?? contractState ?? contractType);
  });

  protected readonly viewOptions = computed(() =>
    this.views().map((view) => ({ value: view, label: this.text(VIEW_KEYS[view]) })),
  );
  protected readonly columns = computed(() => {
    const middle = {
      students: STUDENT_COLUMNS,
      staff: STAFF_COLUMNS,
      everyone: EVERYONE_COLUMNS,
    }[this.filters().view];
    const last =
      this.filters().view === 'everyone' ? 'people.fields.situation' : 'people.fields.state';
    return ['people.fields.name', ...middle, last].map((key) => this.text(key));
  });
  protected readonly segments = computed<readonly Segment<PartValue>[]>(() => {
    if (this.filters().view === 'staff') {
      const counts = this.staffCounts.map(({ state, page }) => ({
        state,
        count: valueOf(page)?.total,
      }));
      return counts.every((one) => one.count !== undefined)
        ? counts.map(({ state, count = 0 }) =>
            this.part(state, CONTRACT_STATE_LOOKS[state].key, count),
          )
        : [];
    }
    const former = valueOf(this.formerCount)?.total;
    const current = valueOf(this.currentCount)?.total;
    return this.filters().view === 'students' && former !== undefined && current !== undefined
      ? [
          this.part('CURRENT', 'people.directory.current', current),
          this.part('FORMER', 'people.directory.former', former),
        ]
      : [];
  });
  protected readonly selectedSegment = computed<PartValue | null>(() => {
    const { presence, contractState } = this.filters();
    return presence === null ? contractState : PRESENCE_PARTS[presence];
  });

  protected readonly contractTypes = CONTRACT_TYPES;
  protected readonly contractTypeKeys = CONTRACT_TYPE_KEYS;

  protected changeView(view: DirectoryView): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { view } });
  }

  /** Un filtre change la liste : on repart de la première page. */
  protected update(change: Partial<DirectoryFilters>): Promise<boolean> {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: addressOf({ ...this.filters(), page: 0, ...change }),
      queryParamsHandling: 'merge',
    });
  }

  protected async search(query: string): Promise<void> {
    if (this.filters().page > 0) {
      await this.update({ page: 0 });
    }
    this.query.set(query);
  }

  protected chooseSegment(value: PartValue | null): void {
    void this.update({
      presence: PRESENCES.find((one) => PRESENCE_PARTS[one] === value) ?? null,
      contractState: CONTRACT_STATES.find((state) => state === value) ?? null,
    });
  }

  protected chooseDepartment(id: string): void {
    this.departmentId.set(Number(id));
    void this.update({ promotionId: null });
  }

  protected choosePromotion(id: string): void {
    void this.update({ promotionId: id === '' ? null : Number(id) });
  }

  protected chooseContractType(value: string): void {
    void this.update({ contractType: CONTRACT_TYPES.find((type) => type === value) ?? null });
  }

  protected clear(): void {
    this.query.set('');
    this.changeView(this.filters().view);
  }

  protected reload(): void {
    reloadAll(this.shownResources());
  }

  private currentPage() {
    switch (this.filters().view) {
      case 'students': {
        const page = valueOf(this.students);
        return page && { total: page.total, rows: page.items.map(studentRow) };
      }
      case 'staff': {
        const page = valueOf(this.staff);
        return page && { total: page.total, rows: page.items.map(staffRow) };
      }
      case 'everyone': {
        const page = valueOf(this.everyone);
        return page && { total: page.total, rows: page.items.map(personRow) };
      }
    }
  }

  private requestFor(
    view: DirectoryView,
    filters: ListRequest['filters'],
  ): ListRequest | undefined {
    return this.filters().view === view
      ? { page: this.filters().page, query: this.query(), filters }
      : undefined;
  }

  private countRequest(presence: Presence): ListRequest | undefined {
    const { view, promotionId } = this.filters();
    return view === 'students'
      ? { page: 0, size: 1, filters: { ...presenceParams(presence), promotionId } }
      : undefined;
  }

  private part(value: PartValue, key: string, count: number): Segment<PartValue> {
    const countText = count.toLocaleString(localeOf(this.transloco.activeLang()));
    return { value, label: this.text(key), count, countText, selectable: true };
  }

  private text(key: string): string {
    return this.transloco.translate(key, {}, this.transloco.activeLang());
  }
}

/** L'API a un filtre pour chacun. Un nouvel inscrit à une année prévue n'est ni l'un ni l'autre. */
function presenceParams(presence: Presence | null) {
  return { current: presence === 'current' || null, former: presence === 'former' || null };
}
