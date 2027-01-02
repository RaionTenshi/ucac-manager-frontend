import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { currentYearOf, progressOf } from '@core/academic-years/services/year-reading';
import { Permission, PERMISSIONS, YEAR_PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { daysOfMonth, monthOf } from '@core/calendar/services/calendar-month';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { readAgainEvery } from '@core/http/services/repeated-reading';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { StudentReport } from '@core/presence/services/student-report';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { Session } from '@core/sessions/models/session';
import { SessionBlocks } from '@core/sessions/services/session-blocks';
import { minutesUntil, stateAt } from '@core/sessions/services/session-timing';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ShortcutCard } from '@shared/ui/molecules/shortcut-card/shortcut-card';
import { DayRibbon } from '@shared/ui/organisms/day-ribbon/day-ribbon';
import { NextUpPanel } from '@shared/ui/organisms/next-up-panel/next-up-panel';
import { PeriodPanel } from '@shared/ui/organisms/period-panel/period-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { HomeApi } from '../../services/home-api';
import { OwnSessions } from '../../services/own-sessions';

/** Assez souvent pour voir la signature s'ouvrir, sans user la batterie ni le forfait. */
const SIGNATURE_REFRESH_MS = 15_000;
const HOUR_MINUTES = 60;
const DAY_MINUTES = 24 * HOUR_MINUTES;

@Component({
  selector: 'app-home',
  imports: [
    Button,
    ButtonLink,
    ContentPage,
    DayRibbon,
    EmptyState,
    ErrorState,
    FullNamePipe,
    Icon,
    LocalDatePipe,
    LocalNumberPipe,
    NextUpPanel,
    PeriodPanel,
    RouterLink,
    RuleNotice,
    ShortcutCard,
    Skeleton,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './home.html',
})
export class Home {
  private readonly account = inject(CurrentAccount);
  private readonly api = inject(HomeApi);
  private readonly years = this.api.yearsResource();
  private readonly blocks = inject(SessionBlocks);
  private readonly router = inject(Router);
  private readonly online = inject(NetworkStatus).online;
  private readonly transloco = inject(TranslocoService);

  protected readonly firstName = computed(() => this.account.user()?.firstName ?? '');
  protected readonly canViewStructure = computed(() => this.account.has(PERMISSIONS.viewStructure));
  protected readonly canViewPeople = computed(
    () => this.account.has(PERMISSIONS.viewStudents) || this.account.has(PERMISSIONS.viewStaff),
  );
  /** Le raccourci mène aux comptes, ou aux rôles pour celui qui ne peut voir qu'eux. */
  protected readonly accountsLink = computed(() => {
    const { inviteUsers, viewAccounts, assignRoles, createRoles, updateRoles } = PERMISSIONS;
    const hasOne = (permissions: readonly Permission[]) =>
      permissions.some((one) => this.account.has(one));
    if (hasOne([inviteUsers, viewAccounts, assignRoles])) {
      return '/accounts';
    }
    return hasOne([createRoles, updateRoles]) ? '/roles' : null;
  });
  protected readonly canViewYears = computed(() =>
    YEAR_PERMISSIONS.some((one) => this.account.has(one)),
  );
  protected readonly ownPathLink = computed(() => {
    const user = this.account.user();
    return user?.situations.includes('STUDENT') ? `/years/students/${user.personId}` : null;
  });
  private readonly childList = this.api.childrenResource(
    () => this.account.user()?.situations.includes('PARENT') ?? false,
  );
  protected readonly children = computed(() => valueOf(this.childList) ?? []);
  protected readonly childrenFailure = computed(() => firstFailureOf([this.childList]));
  protected readonly hasShortcuts = computed(
    () =>
      this.canViewPeople() ||
      this.canViewYears() ||
      this.canViewStructure() ||
      this.accountsLink() !== null ||
      this.ownPathLink() !== null ||
      this.isStaff() ||
      this.canViewPresence() ||
      this.children().length > 0,
  );
  protected readonly canViewPresence = computed(() => this.account.has(PERMISSIONS.viewPresence));
  protected readonly isStaff = computed(
    () => this.account.user()?.situations.includes('STAFF') ?? false,
  );
  /** Ces deux nombres sont un plus : s'ils manquent, la carte garde son texte ordinaire. */
  private readonly presenceCount = inject(StudentReport).totalsResource(() => {
    const [user, year] = [this.account.user(), currentYearOf(valueOf(this.years) ?? [])];
    return user?.situations.includes('STUDENT') && year
      ? { personId: user.personId, yearId: year.id }
      : undefined;
  });
  protected readonly ownPresence = computed(() => valueOf(this.presenceCount));
  private readonly today = computed(() => schoolClockOf(this.own.now()).day);
  private readonly hourCount = this.api.ownHoursResource(() =>
    this.isStaff() ? daysOfMonth(monthOf(this.today())) : undefined,
  );
  protected readonly ownHours = computed(() => valueOf(this.hourCount));
  protected readonly failure = computed(() => firstFailureOf([this.years]));
  protected readonly loaded = computed(() => valueOf(this.years) !== null);
  /** L'année ouverte et son avancement. `null` s'il n'y en a pas. */
  protected readonly openYear = computed(() => {
    const year = currentYearOf(valueOf(this.years) ?? []);
    return year?.state === 'OPEN' ? { ...year, progress: progressOf(year, new Date()) } : null;
  });

  /** Un parent n'a pas de séances à lui : on ne les demande pas. */
  protected readonly own = new OwnSessions(() => {
    const situations = this.account.user()?.situations ?? [];
    return situations.includes('STUDENT') || situations.includes('STAFF');
  });
  /** La prochaine séance, ou celle en cours, en textes. */
  protected readonly nextUp = computed(() => {
    const session = this.own.next();
    if (!session) {
      return null;
    }
    const now = this.own.now();
    const live = stateAt(session, now) === 'RUNNING';
    return {
      session,
      live,
      countdown: this.countdownText(live ? session.end : session.start, live),
      details: [
        [session.activity.siteName, session.building?.name].filter(Boolean).join(', '),
        this.blocks.hostNames(session),
        session.activity.classNames.join(', '),
      ].filter((one) => one !== ''),
    };
  });
  /** Le panneau du dessus est déjà sombre : dans la journée, aucun bloc ne l'est. */
  protected readonly todayBlocks = computed(() =>
    this.blocks.of(this.own.today(), this.own.now(), false),
  );
  protected readonly freeText = (minutes: number) =>
    this.text('timetable.free', { time: this.blocks.durationText(minutes) });

  // La présence : signer pour un étudiant, tenir la feuille pour un intervenant.
  private readonly signatureList = this.api.openSignaturesResource(() => this.awaitsSignature());
  /** Pendant une séance où l'étudiant signe, on regarde si une signature s'ouvre. */
  private readonly awaitsSignature = computed(() => {
    const next = this.nextUp();
    return (
      next !== null &&
      next.live &&
      next.session.activity.presenceMode !== 'NONE' &&
      !this.isHost(next.session) &&
      (this.account.user()?.situations.includes('STUDENT') ?? false)
    );
  });
  protected readonly toSign = computed(
    () => (valueOf(this.signatureList) ?? []).find((one) => !one.signed) ?? null,
  );
  protected readonly runsPresence = computed(() => {
    const next = this.nextUp();
    return (
      next !== null &&
      next.live &&
      next.session.activity.presenceMode === 'TEACHER' &&
      this.isHost(next.session)
    );
  });
  private readonly checkList = this.api.sessionsToCheckResource(() => this.isStaff());
  protected readonly checkFailure = computed(() => firstFailureOf([this.checkList]));
  protected readonly toCheck = computed(() =>
    (valueOf(this.checkList) ?? [])
      .filter((one) => Date.parse(one.finalAt) > this.own.now().getTime())
      .map((one) => ({ session: one.session, limit: schoolClockOf(one.finalAt) })),
  );

  constructor() {
    readAgainEvery(
      () => (this.awaitsSignature() && this.online() ? SIGNATURE_REFRESH_MS : null),
      () => this.signatureList.reload(),
    );
  }

  protected reloadCheck(): void {
    this.checkList.reload();
  }

  protected openSession(id: number): void {
    void this.router.navigate(['/sessions', id]);
  }

  protected reloadChildren(): void {
    this.childList.reload();
  }

  protected reload(): void {
    this.years.reload();
  }

  private isHost(session: Session): boolean {
    return session.hosts.some((one) => one.personId === this.account.user()?.personId);
  }

  /** Au-delà d'un jour, compter les heures n'aide plus : on compte les jours. */
  private countdownText(moment: string, live: boolean): string {
    const minutes = minutesUntil(moment, this.own.now());
    if (minutes >= DAY_MINUTES) {
      return this.text('home.inDays', { days: Math.floor(minutes / DAY_MINUTES) });
    }
    const time = this.blocks.durationText(minutes);
    return this.text(live ? 'timetable.timeLeft' : 'timetable.startsIn', { time });
  }

  private text(key: string, params: Record<string, string | number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
