import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { LIST_SIZE } from '@core/http/services/list-params';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { YEAR_RESULT_LOOKS } from '@core/progressions/models/year-result-looks';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { ReadinessChecklist } from '@shared/ui/molecules/readiness-checklist/readiness-checklist';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { PreparationResult } from '../../models/transition';
import { YearApi } from '../../services/year-api';
import { placedPromotions } from '../../services/year-classes';
import { StartObstacle, startObstacle } from '../../services/year-rules';

const OBSTACLE_KEYS: Readonly<Record<StartObstacle, string>> = {
  closed: 'years.start.obstacle.closed',
  previousOpen: 'years.start.obstacle.previousOpen',
  skipped: 'years.start.obstacle.skipped',
  laterOpened: 'years.start.obstacle.laterOpened',
};

/** Y4 : la rentrée est-elle prête ? */
@Component({
  selector: 'app-year-start',
  imports: [
    Breadcrumb,
    Button,
    ButtonLink,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FullNamePipe,
    Icon,
    LocalDatePipe,
    Pagination,
    ReadinessChecklist,
    RouterLink,
    RuleNotice,
    Skeleton,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './year-start.html',
})
export class YearStart {
  private readonly api = inject(YearApi);
  private readonly structure = inject(SchoolStructure);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);

  readonly yearId = input.required({ transform: numberAttribute });

  protected readonly canPrepare = computed(() => this.account.has(PERMISSIONS.prepareYears));
  protected readonly canOpen = computed(() => this.account.has(PERMISSIONS.switchYears));
  protected readonly canViewStructure = computed(() => this.account.has(PERMISSIONS.viewStructure));
  protected readonly canViewResults = computed(() =>
    this.account.has(PERMISSIONS.viewProgressions),
  );

  private readonly yearList = this.structure.yearsResource();
  private readonly years = computed(() => valueOf(this.yearList) ?? []);
  protected readonly year = computed(() => this.years().find((one) => one.id === this.yearId()));
  protected readonly yearMissing = computed(() => valueOf(this.yearList) !== null && !this.year());
  protected readonly obstacleKey = computed(() => {
    const year = this.year();
    const obstacle = year && startObstacle(year, this.years());
    return obstacle ? OBSTACLE_KEYS[obstacle] : null;
  });
  private readonly isReachable = computed(() => !!this.year() && this.obstacleKey() === null);

  protected readonly page = linkedSignal({ source: this.yearId, computation: () => 0 });
  /** Lire qui n'a pas de place demande le droit de préparer. */
  private readonly checkResource = this.api.preparationResource(() =>
    this.canPrepare() && this.isReachable()
      ? { yearId: this.yearId(), page: this.page() }
      : undefined,
  );
  protected readonly check = computed(() => valueOf(this.checkResource));
  protected readonly pageCount = computed(() =>
    Math.ceil((this.check()?.missing.total ?? 0) / LIST_SIZE),
  );
  private readonly resources = [this.yearList, this.checkResource];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  private readonly readsClasses = computed(() => this.canViewStructure() && this.isReachable());
  private readonly placements = this.structure.yearPlacementsResource(() =>
    this.readsClasses() ? this.yearId() : undefined,
  );
  private readonly promotions = this.structure.everyPromotion(this.readsClasses);
  private readonly classes = this.structure.everyClass(this.readsClasses);
  protected readonly placed = computed(() => {
    const placements = valueOf(this.placements);
    const promotions = this.promotions.items();
    const classes = this.classes.items();
    return placements && promotions && classes
      ? placedPromotions(placements, promotions, classes)
      : null;
  });

  protected readonly online = inject(NetworkStatus).online;
  protected readonly looks = YEAR_RESULT_LOOKS;
  protected readonly panel = new PanelState<'prepare' | 'open'>();
  /** Ce que la dernière préparation a ajouté. */
  protected readonly prepared = signal<PreparationResult | null>(null);
  /** Sans droit de lire la liste, seul un refus du serveur dit qu'il manque des places. */
  protected readonly needsAgreement = computed(
    () =>
      this.check()?.complete === false ||
      this.panel.failure()?.code === 'YEAR_PREPARATION_INCOMPLETE',
  );

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected prepare(): void {
    void this.panel.run(
      this.api.prepare(this.yearId()),
      (result) => {
        this.prepared.set(result);
        this.page.set(0);
        this.reload();
      },
      () => this.reload(),
    );
  }

  protected open(year: string): void {
    void this.panel.run(
      this.api.open(this.yearId(), this.needsAgreement()),
      () => {
        this.confirmation.show('years.done.opened', { year });
        this.reload();
      },
      () => this.reload(),
    );
  }

  protected reload(): void {
    reloadAll([...this.resources, this.placements]);
  }
}
