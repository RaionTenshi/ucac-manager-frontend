import { Component, computed, inject, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { currentYearOf, progressOf } from '@core/academic-years/services/year-reading';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { PeriodPanel } from '@shared/ui/organisms/period-panel/period-panel';
import { Stage } from '@shared/ui/organisms/stage-track/stage';
import { StageTrack } from '@shared/ui/organisms/stage-track/stage-track';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { PromotionProgressCard } from '../../components/molecules/promotion-progress-card/promotion-progress-card';
import { YearForm } from '../../components/organisms/year-form/year-form';
import { YearDates } from '../../models/transition';
import { YEAR_STATE_LOOKS } from '../../models/year-texts';
import { ResultApi } from '../../services/result-api';
import { progressByPromotion } from '../../services/result-rules';
import { YearApi } from '../../services/year-api';
import { nextStep, startObstacle, suggestedDates, YearStepKind } from '../../services/year-rules';

/** Créer une année (`null`), ou corriger les dates de celle-ci. */
interface YearPanel {
  readonly corrected: AcademicYear | null;
  /** Fixées à l'ouverture : relire les années ne doit pas effacer la saisie. */
  readonly dates: YearDates;
}

/** Y1 : où en est l'école dans son calendrier ? */
@Component({
  selector: 'app-year-list',
  imports: [
    Button,
    ButtonLink,
    ContentPage,
    EmptyState,
    ErrorState,
    FormPanel,
    Icon,
    LocalDatePipe,
    PeriodPanel,
    PromotionProgressCard,
    RouterLink,
    RuleNotice,
    Skeleton,
    StageTrack,
    StatusChip,
    TranslocoPipe,
    YearForm,
  ],
  templateUrl: './year-list.html',
})
export class YearList {
  private readonly api = inject(YearApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);

  protected readonly canCreate = computed(() => this.account.has(PERMISSIONS.createYears));
  protected readonly canClose = computed(() => this.account.has(PERMISSIONS.switchYears));
  protected readonly canViewResults = computed(() =>
    this.account.has(PERMISSIONS.viewProgressions),
  );
  private readonly canStart = computed(
    () => this.canClose() || this.account.has(PERMISSIONS.prepareYears),
  );

  private readonly yearList = inject(SchoolStructure).yearsResource();
  protected readonly years = computed(() => valueOf(this.yearList));
  protected readonly failure = computed(() => firstFailureOf([this.yearList]));
  protected readonly openYear = computed(() => {
    const year = this.years()?.find((one) => one.state === 'OPEN');
    return year && { ...year, progress: progressOf(year, new Date()) };
  });

  private readonly countList = inject(ResultApi).countsResource(() =>
    this.canViewResults() ? this.openYear()?.id : undefined,
  );
  protected readonly countFailure = computed(() => firstFailureOf([this.countList]));
  protected readonly promotions = computed(() => {
    const counts = valueOf(this.countList);
    return counts && progressByPromotion(counts);
  });
  /** Un droit limité ne donne pas les nombres de toute l'école : le titre doit le dire. */
  protected readonly seesWholeSchool = computed(() =>
    this.account.can(PERMISSIONS.viewProgressions, {}),
  );

  protected readonly step = computed(() => {
    const years = this.years();
    // Tant qu'on ne sait pas s'il reste des étudiants à décider, proposer « Fermer » serait faux.
    if (!years || (this.openYear() && this.canViewResults() && !this.promotions())) {
      return null;
    }
    const undecided =
      this.promotions()?.reduce((sum, promotion) => sum + promotion.undecided, 0) ?? null;
    return nextStep({ years, undecided, canDo: (kind) => this.canDo(kind) });
  });

  /** L'année choisie dans la frise. Au départ, celle qui compte aujourd'hui. */
  protected readonly selectedId = linkedSignal(() => currentYearOf(this.years() ?? [])?.id ?? null);
  protected readonly selected = computed(() => {
    const years = this.years() ?? [];
    const year = years.find((one) => one.id === this.selectedId());
    return (
      year && {
        ...year,
        look: YEAR_STATE_LOOKS[year.state],
        canStart: this.canStart() && startObstacle(year, years) === null,
      }
    );
  });
  protected readonly stages = computed<readonly Stage[]>(() =>
    [...(this.years() ?? [])].reverse().map((year) => {
      const look = YEAR_STATE_LOOKS[year.state];
      return {
        id: year.id,
        label: year.name,
        state: this.transloco.translate<string>(look.key, {}, this.transloco.activeLang()),
        tone: look.tone,
        icon: look.icon,
      };
    }),
  );

  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<YearPanel>();
  private readonly suggestion = computed(() => suggestedDates(this.years() ?? []));
  /** « 2027-2028 » */
  protected readonly suggestedName = computed(() => {
    const { startDate, endDate } = this.suggestion();
    return `${startDate.slice(0, 4)}-${endDate.slice(0, 4)}`;
  });
  protected readonly otherYears = computed(() =>
    (this.years() ?? []).filter((year) => year.id !== this.panel.current()?.corrected?.id),
  );

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected openForm(corrected: AcademicYear | null): void {
    const { startDate, endDate } = corrected ?? this.suggestion();
    this.panel.open({ corrected, dates: { startDate, endDate } });
  }

  protected save(dates: YearDates): void {
    const corrected = this.panel.current()?.corrected;
    const call = corrected ? this.api.correctDates(corrected.id, dates) : this.api.create(dates);
    const name = `${dates.startDate.slice(0, 4)}-${dates.endDate.slice(0, 4)}`;
    void this.panel.run(
      call,
      () => {
        this.confirmation.show(corrected ? 'years.done.corrected' : 'years.done.created', { name });
        this.reload();
      },
      this.refused,
    );
  }

  protected reload(): void {
    reloadAll([this.yearList, this.countList]);
  }

  /** Une réponse perdue a peut-être créé l'année : on relit, sans jamais renvoyer. */
  private readonly refused = (failure: ApiFailure): void => {
    if (failure.code === null || failure.code === 'YEAR_OVERLAP') {
      this.yearList.reload();
    }
  };

  private canDo(kind: YearStepKind): boolean {
    switch (kind) {
      case 'create':
        return this.canCreate();
      case 'decide':
        return this.canViewResults() && this.account.has(PERMISSIONS.decideResults);
      case 'close':
        return this.canClose();
      case 'start':
        return this.canStart();
    }
  }
}
