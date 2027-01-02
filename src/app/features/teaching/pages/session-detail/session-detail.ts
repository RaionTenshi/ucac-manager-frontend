import { Component, computed, inject, input, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { isOnSchoolTime } from '@core/calendar/services/school-time';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { SESSION_STATE_LOOKS } from '@core/sessions/models/session-state-looks';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { AvatarStack } from '@shared/ui/molecules/avatar-stack/avatar-stack';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ReasonForm } from '@shared/ui/organisms/reason-form/reason-form';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { LocalTitlePipe } from '@shared/pipes/local-title-pipe';
import {
  SessionForm,
  SessionFormValues,
} from '../../components/organisms/session-form/session-form';
import { ActivityApi } from '../../services/activity-api';
import { LONGEST_REASON } from '../../services/activity-limits';
import { sessionActionsOf } from '../../services/session-actions';
import { SessionApi } from '../../services/session-api';
import { presenceLinkOf } from '../../services/presence-link';
import { SessionChoices } from '../../services/session-choices';

type SessionPanel = 'change' | 'correct' | 'cancel' | 'notHeld';

const PANEL_KEYS: Readonly<Record<SessionPanel, string>> = {
  change: 'sessions.change',
  correct: 'sessions.correct',
  cancel: 'sessions.cancel',
  notHeld: 'sessions.markNotHeld',
};
/** Ces refus disent que la séance n'est plus dans l'état affiché. */
const OUTDATED_CODES: readonly (string | null)[] = [
  'SESSION_STARTED',
  'SESSION_NOT_STARTED',
  'SESSION_CANCELLED',
  null,
];

/** P5 : une séance, et ce qu'on peut en faire (PRG-10 à PRG-13, PRG-19). */
@Component({
  selector: 'app-session-detail',
  imports: [
    AvatarStack,
    Breadcrumb,
    Button,
    ButtonLink,
    ContentPage,
    EmptyState,
    ErrorState,
    FormPanel,
    Icon,
    LocalDatePipe,
    LocalNumberPipe,
    LocalTitlePipe,
    ReasonForm,
    RouterLink,
    SessionForm,
    Skeleton,
    StatusChip,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './session-detail.html',
})
export class SessionDetail {
  private readonly api = inject(SessionApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly names = inject(FullNamePipe);
  private readonly clock = inject(SchoolClock);

  readonly sessionId = input.required({ transform: numberAttribute });

  private readonly one = this.api.sessionResource(this.sessionId);
  protected readonly session = computed(() => valueOf(this.one));
  /** Le serveur refuse l'activité à un étudiant et à un parent : on ne la demande donc pas. */
  private readonly isStaff = computed(
    () =>
      this.account.has(PERMISSIONS.viewTimetables) ||
      (this.account.user()?.situations.includes('STAFF') ?? false),
  );
  private readonly activityResource = inject(ActivityApi).activityResource(() =>
    this.isStaff() ? this.session()?.activity.id : undefined,
  );
  /** `null` si l'activité ne peut pas être lue : la page reste alors en lecture seule. */
  protected readonly activity = computed(() => valueOf(this.activityResource));
  private readonly yearList = inject(SchoolStructure).yearsResource();
  private readonly year = computed(() => {
    const yearId = this.activity()?.classes[0]?.yearId;
    return valueOf(this.yearList)?.find((one) => one.id === yearId) ?? null;
  });

  protected readonly failure = computed(() => firstFailureOf([this.one]));
  protected readonly notFound = computed(() => this.failure()?.code === 'RESOURCE_NOT_FOUND');

  protected readonly look = computed(() => {
    const state = this.session()?.state;
    return state ? SESSION_STATE_LOOKS[state] : null;
  });
  protected readonly classNames = computed(
    () => this.session()?.activity.classNames.join(', ') ?? '',
  );
  protected readonly onSchoolTime = isOnSchoolTime(new Date());
  protected readonly parents = computed(() => {
    const activity = this.activity();
    return activity
      ? [
          ...(this.account.has(PERMISSIONS.viewTimetables)
            ? [{ label: this.text('teaching.activities.title'), link: '/activities' }]
            : []),
          { label: activity.name, link: `/activities/${activity.id}` },
        ]
      : [{ label: this.text('timetable.title'), link: '/timetable' }];
  });

  protected readonly actions = computed(() => {
    const session = this.session();
    return (
      session &&
      sessionActionsOf(
        session,
        this.activity(),
        this.year()?.state ?? null,
        {
          personId: this.account.user()?.personId,
          can: (permission, target) => this.account.can(permission, target),
        },
        new Date(),
      )
    );
  });
  /** Signer, tenir la feuille, ou la lire : selon qui regarde, et quand. */
  protected readonly presenceLink = computed(() => {
    const session = this.session();
    const user = this.account.user();
    return session && user
      ? presenceLinkOf(
          session,
          {
            personId: user.personId,
            isStudent: user.situations.includes('STUDENT'),
            seesPresence: this.account.has(PERMISSIONS.viewPresence),
          },
          this.clock.now(),
        )
      : null;
  });
  /** Pour une année prévue, le serveur ne prévient personne. */
  private readonly isPlannedYear = computed(() => this.year()?.state === 'PLANNED');

  protected readonly panel = new PanelState<SessionPanel>();
  protected readonly panelTitle = computed(() => {
    const open = this.panel.current();
    return open ? this.text(PANEL_KEYS[open]) : '';
  });
  protected readonly reasonMessage = computed(() => {
    const message =
      this.panel.current() === 'notHeld' ? 'sessions.notHeldHelp' : 'sessions.cancelHelp';
    return `${this.text(message)} ${this.noticeText()}`;
  });
  protected readonly longestReason = LONGEST_REASON;
  protected readonly refusalText = computed(() => {
    const failure = this.panel.failure();
    return failure && (failure.message ?? this.text(failure.fallbackKey));
  });
  protected readonly noticeText = computed(() =>
    this.text(this.isPlannedYear() ? 'sessions.nobodyTold' : 'sessions.peopleTold'),
  );
  protected readonly choices = new SessionChoices({
    needed: () => ['change', 'correct'].includes(this.panel.current() ?? ''),
    mode: () => this.session()?.activity.presenceMode ?? null,
    siteId: () => this.session()?.activity.siteId,
    year: () => this.year(),
    currentHosts: () => this.session()?.hosts ?? [],
  });
  protected readonly choicesFailure = computed(() => firstFailureOf(this.choices.resources));
  protected readonly online = inject(NetworkStatus).online;

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected hostNames(): readonly string[] {
    return (this.session()?.hosts ?? []).map((one) => this.names.transform(one));
  }

  protected save({ sessions: [changed], reason }: SessionFormValues): void {
    if (changed) {
      this.send(this.api.change(this.sessionId(), changed, reason), 'sessions.done.changed');
    }
  }

  protected giveReason(reason: string): void {
    if (this.panel.current() === 'cancel') {
      this.send(this.api.cancel(this.sessionId(), reason), 'sessions.done.cancelled');
    } else {
      this.send(this.api.markNotHeld(this.sessionId(), reason), 'sessions.done.notHeld');
    }
  }

  protected reload(): void {
    reloadAll([this.one, this.activityResource, this.yearList]);
  }

  protected reloadChoices(): void {
    reloadAll(this.choices.resources);
  }

  private send(action: ReturnType<SessionApi['cancel']>, doneKey: string): void {
    void this.panel.run(
      action,
      () => {
        this.confirmation.show(doneKey);
        this.one.reload();
      },
      (failure: ApiFailure) => {
        if (OUTDATED_CODES.includes(failure.code)) {
          this.one.reload();
        }
      },
    );
  }

  private text(key: string): string {
    return this.transloco.translate(key, {}, this.transloco.activeLang());
  }
}
