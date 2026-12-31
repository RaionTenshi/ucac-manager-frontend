import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LeaveQuestion } from '@core/forms/services/leave-question';
import { PanelState } from '@core/forms/services/panel-state';
import { LIST_SIZE } from '@core/http/services/list-params';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { pageFrom, pageTo, wholeNumber } from '@core/routing/address-number';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FocusOnShow } from '@shared/directives/focus-on-show';
import { localeOf } from '@shared/models/language';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { ProgressBar } from '@shared/ui/atoms/progress-bar/progress-bar';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { ActionBar } from '@shared/ui/molecules/action-bar/action-bar';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { StepTrail } from '@shared/ui/molecules/step-trail/step-trail';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { InvitationReport } from '../../components/organisms/invitation-report/invitation-report';
import { InviteeList } from '../../components/organisms/invitee-list/invitee-list';
import { Invitee } from '../../models/invitation';
import { AccessRights } from '../../services/access-rights';
import { InvitationApi } from '../../services/invitation-api';
import { InvitationRun } from '../../services/invitation-run';
import { RoleApi } from '../../services/role-api';

type InviteStep = 'choose' | 'review' | 'result';
const STEPS: readonly InviteStep[] = ['choose', 'review', 'result'];

/** C3 : qui dois-je faire entrer ? De vrais emails partent à la fin. */
@Component({
  selector: 'app-invite',
  imports: [
    ActionBar,
    Breadcrumb,
    Button,
    ButtonLink,
    ChoiceSwitch,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FocusOnShow,
    FormField,
    Icon,
    InvitationReport,
    InviteeList,
    Pagination,
    ProgressBar,
    RouterLink,
    RuleNotice,
    SearchBox,
    SelectInput,
    Skeleton,
    StepTrail,
    TranslocoPipe,
  ],
  templateUrl: './invite.html',
  host: { '(window:beforeunload)': 'warnBeforeReload($event)' },
})
export class Invite implements OnDestroy {
  private readonly api = inject(InvitationApi);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly online = inject(NetworkStatus).online;
  protected readonly rights = inject(AccessRights);

  private readonly address = toSignal(this.route.queryParamMap);
  /** Ce que montre la liste. Le nom cherché n'est jamais dans l'adresse (SEC-03). */
  protected readonly filters = computed(() => {
    const read = (name: string) => this.address()?.get(name) ?? undefined;
    return {
      view: read('view') === 'fix' ? ('fix' as const) : ('ready' as const),
      promotionId: wholeNumber(read('promotion'), 1),
      page: pageFrom(read('page')),
    };
  });
  protected readonly query = signal('');

  private readonly ready = this.api.inviteesResource('invitable', () => this.requestFor('ready'));
  private readonly toFix = this.api.inviteesResource('not-invitable', () => this.requestFor('fix'));
  private readonly shown = computed(() =>
    this.filters().view === 'fix' ? this.toFix : this.ready,
  );
  protected readonly failure = computed(() => firstFailureOf([this.shown()]));
  protected readonly list = computed(() => {
    const page = valueOf(this.shown());
    return page && { ...page, pageCount: Math.ceil(page.total / LIST_SIZE) };
  });
  protected readonly filtered = computed(
    () => this.query() !== '' || this.filters().promotionId !== null,
  );
  protected readonly viewOptions = computed(() => [
    { value: 'ready' as const, label: this.text('accounts.invite.ready') },
    { value: 'fix' as const, label: this.text('accounts.invite.toFix') },
  ]);
  protected readonly promotions = inject(SchoolStructure).everyPromotion(
    this.rights.canViewStructure,
  ).items;

  /** Les personnes cochées, gardées d'une page de la liste à l'autre. */
  private readonly chosen = signal<ReadonlyMap<number, Invitee>>(new Map());
  protected readonly chosenIds = computed<ReadonlySet<number>>(() => new Set(this.chosen().keys()));
  protected readonly chosenText = computed(() => this.countText(this.chosen().size));
  protected readonly wholePromotion = new PanelState<never>();

  protected readonly step = signal<InviteStep>('choose');
  protected readonly stepNumber = computed(() => STEPS.indexOf(this.step()));
  protected readonly run = new InvitationRun(this.api);
  protected readonly leaving = new LeaveQuestion();

  private readonly roleList = inject(RoleApi).rolesResource(this.rights.canAssign);
  protected readonly roles = computed(() =>
    (valueOf(this.roleList) ?? []).filter((role) => this.rights.mayGiveRole(role)),
  );
  protected readonly roleId = signal<number | null>(null);

  protected readonly offlineReason = computed(() =>
    this.online() ? null : this.text('offline.action'),
  );

  ngOnDestroy(): void {
    this.run.stop();
  }

  canLeave(): boolean | Promise<boolean> {
    return this.hasSomethingToLose() ? this.leaving.ask() : true;
  }

  protected warnBeforeReload(event: Event): void {
    if (this.hasSomethingToLose()) {
      event.preventDefault();
    }
  }

  protected update(change: {
    view?: 'ready' | 'fix';
    promotionId?: number | null;
    page?: number;
  }): Promise<boolean> {
    const { view, promotionId, page } = { ...this.filters(), page: 0, ...change };
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        view: view === 'fix' ? view : null,
        promotion: promotionId,
        page: pageTo(page),
      },
    });
  }

  protected async search(query: string): Promise<void> {
    if (this.filters().page > 0) {
      await this.update({ page: 0 });
    }
    this.query.set(query);
  }

  protected choosePromotion(id: string): void {
    void this.update({ promotionId: id === '' ? null : Number(id) });
  }

  protected clear(): void {
    this.query.set('');
    void this.update({ promotionId: null });
  }

  protected toggle(person: Invitee): void {
    if (this.chosen().has(person.personId)) {
      this.drop([person]);
    } else {
      this.add([person]);
    }
  }

  protected togglePage(checked: boolean): void {
    const people = this.list()?.items ?? [];
    if (checked) {
      this.add(people);
    } else {
      this.drop(people);
    }
  }

  protected chooseWholePromotion(promotionId: number): void {
    void this.wholePromotion.run(this.api.allOfPromotion(promotionId), (people) =>
      this.add(people),
    );
  }

  protected emptyChoice(): void {
    this.chosen.set(new Map());
  }

  protected chooseRole(id: string): void {
    this.roleId.set(id === '' ? null : Number(id));
  }

  protected send(): void {
    this.step.set('result');
    void this.run.start([...this.chosen().values()], this.roleId());
  }

  protected inviteWithoutRole(people: readonly Invitee[]): void {
    void this.run.retryWithoutRole(people);
  }

  /** Après l'envoi, la liste a changé : ceux qui sont invités n'y sont plus. */
  protected startAgain(): void {
    this.emptyChoice();
    this.roleId.set(null);
    this.step.set('choose');
    this.shown().reload();
  }

  protected reload(): void {
    this.shown().reload();
  }

  protected countText(count: number): string {
    return this.transloco.translate(
      count === 1 ? 'accounts.invite.chosenOne' : 'accounts.invite.chosen',
      { count: count.toLocaleString(localeOf(this.transloco.activeLang())) },
      this.transloco.activeLang(),
    );
  }

  private hasSomethingToLose(): boolean {
    return this.step() === 'result' ? this.run.running() : this.chosen().size > 0;
  }

  private add(people: readonly Invitee[]): void {
    this.chosen.update(
      (all) => new Map([...all, ...people.map((one) => [one.personId, one] as const)]),
    );
  }

  private drop(people: readonly Invitee[]): void {
    const dropped = new Set(people.map((one) => one.personId));
    this.chosen.update((all) => new Map([...all].filter(([id]) => !dropped.has(id))));
  }

  private requestFor(view: 'ready' | 'fix') {
    const { promotionId, page } = this.filters();
    return this.filters().view === view
      ? { page, query: this.query(), filters: { promotionId } }
      : undefined;
  }

  private text(key: string): string {
    return this.transloco.translate(key, {}, this.transloco.activeLang());
  }
}
