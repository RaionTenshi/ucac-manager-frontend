import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { localeOf } from '@shared/models/language';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { DisclosureSection } from '@shared/ui/molecules/disclosure-section/disclosure-section';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RingGauge } from '@shared/ui/molecules/ring-gauge/ring-gauge';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { Segment } from '@shared/ui/molecules/segmented-bar/segment';
import { SegmentedBar } from '@shared/ui/molecules/segmented-bar/segmented-bar';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { LocalTitlePipe } from '@shared/pipes/local-title-pipe';
import { ActivityForm } from '../../components/organisms/activity-form/activity-form';
import { SessionCard } from '../../components/organisms/session-card/session-card';
import {
  SessionForm,
  SessionFormValues,
} from '../../components/organisms/session-form/session-form';
import { ActivityValues } from '../../models/activity';
import { ActivityType } from '../../models/activity-type';
import { ActivityApi } from '../../services/activity-api';
import { ActivityChoices } from '../../services/activity-choices';
import { groupOf, inOrder, locksOf, SessionGroup } from '../../services/activity-locks';
import { ActivityTypeApi } from '../../services/activity-type-api';
import { coversActivity } from '../../services/session-actions';
import { SessionApi } from '../../services/session-api';
import { SessionChoices } from '../../services/session-choices';
import { daysInTheWay } from '../../services/session-refusals';

type ActivityPanel = 'plan' | 'edit' | 'delete';

/** Le serveur ne donne pas cette partie à cet utilisateur : on ne la montre pas. */
const REFUSALS: readonly string[] = ['ACCESS_DENIED', 'RESOURCE_NOT_FOUND'];

const GROUP_KEYS: Readonly<Record<SessionGroup, string>> = {
  toCome: 'sessions.group.toCome',
  held: 'sessions.group.held',
  missed: 'sessions.group.missed',
};

/** P3 : une activité, ses heures, ses séances et ses participants (PRG-06, PRG-09, PRG-14). */
@Component({
  selector: 'app-activity-detail',
  imports: [
    ActivityForm,
    Breadcrumb,
    Button,
    ConfirmDialog,
    ContentPage,
    DisclosureSection,
    EmptyState,
    ErrorState,
    FormPanel,
    FullNamePipe,
    Icon,
    LocalTitlePipe,
    RingGauge,
    RuleNotice,
    SegmentedBar,
    SessionCard,
    SessionForm,
    Skeleton,
    TranslocoPipe,
  ],
  providers: [FullNamePipe, LocalDatePipe, LocalNumberPipe],
  templateUrl: './activity-detail.html',
})
export class ActivityDetail {
  private readonly api = inject(ActivityApi);
  private readonly sessionApi = inject(SessionApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly dates = inject(LocalDatePipe);
  private readonly numbers = inject(LocalNumberPipe);

  readonly activityId = input.required({ transform: numberAttribute });

  private readonly canViewHours = computed(() => this.account.has(PERMISSIONS.viewHours));
  private readonly one = this.api.activityResource(this.activityId);
  private readonly hourCount = this.api.hoursResource(() =>
    this.canViewHours() ? this.activityId() : undefined,
  );
  private readonly participantList = this.api.participantsResource(this.activityId);
  private readonly sessionList = this.sessionApi.sessionsOf(this.activityId, () => true);
  /** Une lecture par page de séances, et seulement pour les pages qui existent. */
  private readonly countLists = this.sessionList.resources.map((sessions, page) =>
    this.sessionApi.presenceCountsResource(
      this.activityId,
      page,
      () => (valueOf(sessions)?.items.length ?? 0) > 0,
    ),
  );
  private readonly yearList = inject(SchoolStructure).yearsResource();
  protected readonly panel = new PanelState<ActivityPanel>();
  private readonly typeList = inject(ActivityTypeApi).typesResource();

  private readonly resources = [
    this.one,
    this.yearList,
    this.typeList,
    ...this.sessionList.resources,
  ];
  protected readonly failure = computed(() => firstFailureOf(this.resources));
  /** Les heures et les participants ont leurs propres droits : un refus n'empêche pas de lire le reste. */
  private readonly extras = [this.hourCount, this.participantList, ...this.countLists];
  protected readonly extraFailure = computed(() => {
    const failures = this.extras.map((one) => firstFailureOf([one]));
    return failures.find((one) => one !== null && !REFUSALS.includes(one.code ?? '')) ?? null;
  });
  protected readonly activity = computed(() => valueOf(this.one));
  protected readonly hours = computed(() => valueOf(this.hourCount));
  protected readonly participants = computed(() => valueOf(this.participantList));
  protected readonly sessions = computed(() => {
    const sessions = this.sessionList.items();
    return sessions && inOrder(sessions);
  });
  protected readonly year = computed(() => {
    const yearId = this.activity()?.classes[0]?.yearId;
    return valueOf(this.yearList)?.find((one) => one.id === yearId) ?? null;
  });

  protected readonly classNames = computed(() =>
    (this.activity()?.classes ?? []).map((one) => one.className).join(', '),
  );
  protected readonly groupNames = computed(() =>
    (this.activity()?.groups ?? []).map((one) => one.name).join(', '),
  );
  protected readonly companyNames = computed(() =>
    (this.activity()?.companies ?? []).map((one) => one.name).join(', '),
  );

  protected readonly rings = computed(() => {
    const hours = this.hours();
    return hours
      ? [
          {
            label: this.text('teaching.hours.planned'),
            value: hours.planned,
            valueText: this.hoursText(hours.planned),
          },
          {
            label: this.text('teaching.hours.done'),
            value: hours.doneForStudents,
            valueText: this.hoursText(hours.doneForStudents),
          },
        ]
      : [];
  });

  /** Un intervenant sans ce droit ne peut pas ouvrir la liste. */
  protected readonly parents = computed(() =>
    this.account.has(PERMISSIONS.viewTimetables)
      ? [{ label: this.text('teaching.activities.title'), link: '/activities' }]
      : [{ label: this.text('navigation.home'), link: '/' }],
  );

  /** L'état choisi. `null` montre toutes les séances. */
  protected readonly shownGroup = signal<SessionGroup | null>(null);
  protected readonly segments = computed<readonly Segment<SessionGroup>[]>(() => {
    const locale = localeOf(this.transloco.activeLang());
    const sessions = this.sessions() ?? [];
    return (['held', 'toCome', 'missed'] as const).map((value) => {
      const count = sessions.filter((one) => groupOf(one) === value).length;
      return {
        value,
        label: this.text(GROUP_KEYS[value]),
        count,
        countText: count.toLocaleString(locale),
        selectable: count > 0,
      };
    });
  });
  protected readonly shownSessions = computed(() => {
    const group = this.shownGroup();
    return (this.sessions() ?? []).filter((one) => group === null || groupOf(one) === group);
  });

  /** Combien étaient là, par numéro de séance. */
  protected readonly counts = computed(
    () =>
      new Map(
        this.countLists.flatMap((list) => valueOf(list) ?? []).map((one) => [one.sessionId, one]),
      ),
  );

  private readonly writable = computed(() => {
    const year = this.year();
    return year !== null && year.state !== 'CLOSED' && this.activity()?.deleted === false;
  });
  protected readonly isClosed = computed(() => this.year()?.state === 'CLOSED');
  protected readonly canChange = computed(() => this.may(PERMISSIONS.planTeaching));
  protected readonly canPlanSessions = computed(() => this.may(PERMISSIONS.createSessions));

  /** Ce que les séances empêchent de changer (GEN-03). */
  protected readonly locks = computed(() => locksOf(this.sessions() ?? []));
  private readonly pickedType = signal<ActivityType | null>(null);
  protected readonly formType = computed(() => this.pickedType() ?? this.activity()?.type ?? null);
  protected readonly typeChoices = computed(() =>
    this.locks().type ? [] : (valueOf(this.typeList) ?? []),
  );
  protected readonly choices = new ActivityChoices({
    needed: () => this.panel.current() === 'edit' && !this.locks().participants,
    year: () => this.year(),
    behaviour: () =>
      this.panel.current() === 'edit' ? (this.formType()?.behaviour ?? null) : null,
  });
  protected readonly sessionChoices = new SessionChoices({
    needed: () => this.panel.current() === 'plan',
    mode: () => this.activity()?.type.behaviour.presenceMode ?? null,
    siteId: () => this.activity()?.site.id,
    year: () => this.year(),
    currentHosts: () => [],
  });
  /** Une lecture qui échoue dans un panneau se dit dans ce panneau. */
  protected readonly panelFailure = computed(() =>
    firstFailureOf([...this.choices.resources, ...this.sessionChoices.resources]),
  );
  protected readonly online = inject(NetworkStatus).online;

  /** Le serveur donne des moments : on écrit des jours, dans la langue affichée. */
  protected readonly blockingDays = computed(() =>
    daysInTheWay(this.panel.failure()).map((day) => ({
      message: this.dates.transform(day, 'full'),
    })),
  );

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected openEdit(): void {
    const activity = this.activity();
    if (activity) {
      this.pickedType.set(null);
      this.choices.start(
        activity.classes.map((one) => one.placementId),
        activity.companies,
      );
      this.panel.open('edit');
    }
  }

  protected pickType(type: ActivityType): void {
    this.pickedType.set(type);
  }

  protected save(values: ActivityValues): void {
    void this.panel.run(
      this.api.update(this.activityId(), values),
      (saved) => {
        this.confirmation.show('teaching.done.saved', { name: saved.name });
        this.reload();
      },
      this.refused,
    );
  }

  /** Après une réponse perdue, rien n'est renvoyé : on relit d'abord les séances. */
  protected plan({ sessions }: SessionFormValues): void {
    void this.panel.run(
      this.sessionApi.plan(this.activityId(), sessions),
      (planned) => {
        this.confirmation.show('sessions.done.planned', { count: String(planned.length) });
        this.shownGroup.set(null);
        this.reload();
      },
      this.refused,
    );
  }

  protected delete(): void {
    void this.panel.run(this.api.delete(this.activityId()), (deleted) => {
      this.confirmation.show('teaching.done.activityDeleted', { name: deleted.name });
      void this.router.navigate(['/activities']);
    });
  }

  protected reload(): void {
    reloadAll([...this.resources, ...this.extras]);
  }

  protected reloadExtras(): void {
    reloadAll(this.extras);
  }

  protected reloadChoices(): void {
    reloadAll([...this.choices.resources, ...this.sessionChoices.resources]);
  }

  protected hoursText(hours: number): string {
    return this.text('teaching.hours.count', { hours: this.numbers.transform(hours) });
  }

  private readonly refused = (failure: ApiFailure): void => {
    // Une séance a commencé entre-temps, ou la réponse s'est perdue : la page n'est plus sûre.
    if (failure.code === 'ACTIVITY_ALREADY_STARTED' || failure.code === null) {
      reloadAll(this.sessionList.resources);
    }
  };

  private may(permission: string): boolean {
    const activity = this.activity();
    return (
      activity !== null &&
      this.writable() &&
      coversActivity((asked, target) => this.account.can(asked, target), permission, activity)
    );
  }

  private text(key: string, params: Record<string, string> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
