import { Component, computed, effect, inject, linkedSignal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { RouterLink } from '@angular/router';
import { CurrentAccount } from '@core/auth/services/current-account';
import { addDays } from '@core/calendar/services/calendar-day';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { secondsClock } from '@core/calendar/services/seconds-clock';
import { readAgainEvery } from '@core/http/services/repeated-reading';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { SignatureToSign } from '@core/presence/models/signature-to-sign';
import { countdownOf, likelyDuration } from '@core/presence/services/countdown';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { nextSessionOf, stateAt } from '@core/sessions/services/session-timing';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { RoundButton } from '@shared/ui/atoms/button/round-button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { ProgressRing } from '@shared/ui/atoms/progress-ring/progress-ring';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { SignatureCards } from '../../components/molecules/signature-cards/signature-cards';
import { Signing } from '../../services/signing';
import { SigningApi } from '../../services/signing-api';

/** Assez souvent pour voir la signature s'ouvrir, sans user la batterie ni le forfait. */
const REFRESH_MS = 15_000;
const NEXT_DAYS = 6;

/** P1 : « Je suis présent », en un seul appui (PRS-02 à PRS-04). */
@Component({
  selector: 'app-sign',
  imports: [
    Button,
    ContentPage,
    ErrorState,
    Icon,
    LocalDatePipe,
    ProgressRing,
    RoundButton,
    RouterLink,
    RuleNotice,
    SignatureCards,
    Skeleton,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './sign.html',
})
export class Sign {
  private readonly api = inject(SigningApi);
  private readonly account = inject(CurrentAccount);
  private readonly clock = inject(SchoolClock);
  private readonly seconds = secondsClock();
  protected readonly online = inject(NetworkStatus).online;
  protected readonly signing = new Signing();

  private readonly openList = this.api.openSignaturesResource();
  private readonly today = computed(() => schoolClockOf(this.clock.now()).day);
  private readonly sessionList = this.api.ownSessionsResource(() => ({
    from: this.today(),
    to: addDays(this.today(), NEXT_DAYS),
  }));

  /** Une relecture qui échoue ne doit pas effacer le bouton : on garde la dernière réponse. */
  private readonly known = linkedSignal<
    readonly SignatureToSign[] | null,
    readonly SignatureToSign[] | null
  >({
    source: () => valueOf(this.openList),
    computation: (read, previous) => read ?? previous?.value ?? null,
  });
  protected readonly failure = computed(() =>
    this.known() === null ? firstFailureOf([this.openList]) : null,
  );
  protected readonly loading = computed(() => this.known() === null);

  private readonly open = computed(() =>
    (this.known() ?? []).filter((one) => Date.parse(one.closesAt) > this.seconds().getTime()),
  );
  /** Ce qui reste à signer d'abord. Sinon, la signature déjà faite. */
  protected readonly current = computed(() => {
    const isDone = (one: SignatureToSign) => one.signed || one.id === this.signing.signed()?.id;
    const waiting = this.open().find((one) => !isDone(one));
    const shown = waiting ?? this.open()[0];
    return shown ? { ...shown, signed: isDone(shown) } : null;
  });
  private readonly closesAt = computed(() => this.current()?.closesAt);
  private readonly duration = linkedSignal(() => {
    const closesAt = this.closesAt();
    return closesAt ? likelyDuration(closesAt, new Date()) : 1;
  });
  protected readonly countdown = computed(() => {
    const closesAt = this.closesAt();
    return closesAt ? countdownOf(closesAt, this.seconds(), this.duration()) : null;
  });

  /** La séance en cours, sinon la prochaine. Sans présence à prendre, elle ne nous intéresse pas. */
  protected readonly session = computed(() => {
    const sessions = (valueOf(this.sessionList) ?? []).filter(
      (one) => one.activity.presenceMode !== 'NONE',
    );
    const current = this.current();
    return (
      sessions.find((one) => one.id === current?.sessionId) ??
      nextSessionOf(sessions, this.clock.now())
    );
  });
  protected readonly running = computed(() => {
    const session = this.session();
    return session !== null && stateAt(session, this.clock.now()) === 'RUNNING';
  });
  private readonly ownList = this.api.ownSignaturesResource(() => {
    const personId = this.account.user()?.personId;
    const sessionId =
      this.current()?.sessionId ?? (this.running() ? this.session()?.id : undefined);
    return personId === undefined || sessionId === undefined ? undefined : { personId, sessionId };
  });
  /** Un point par signature de la séance, avec son état. */
  protected readonly signatures = computed(() => valueOf(this.ownList) ?? []);
  /** L'heure confirmée par le serveur, tout de suite après l'appui ou à la relecture. */
  protected readonly signedTime = computed(() => {
    const current = this.current();
    const signed = this.signing.signed();
    if (!current?.signed) {
      return null;
    }
    const at =
      signed?.id === current.id
        ? signed.at
        : valueOf(this.ownList)?.find((one) => one.number === current.number)?.signedAt;
    return at ? schoolClockOf(at).time : null;
  });

  constructor() {
    readAgainEvery(
      () => (this.online() && !this.signing.busy() ? REFRESH_MS : null),
      () => this.openList.reload(),
    );
    // Une signature vient de s'ouvrir ou de se fermer : les points de la séance ont changé aussi.
    let shown: number | undefined;
    effect(() => {
      const id = this.current()?.id;
      if (id !== shown) {
        shown = id;
        this.ownList.reload();
      }
    });
  }

  protected async sign(signature: SignatureToSign): Promise<void> {
    await this.signing.sign(signature);
    // Après un refus aussi : la signature est peut-être fermée, ou déjà faite.
    reloadAll([this.openList, this.ownList]);
  }

  protected reload(): void {
    reloadAll([this.openList, this.sessionList, this.ownList]);
  }
}
