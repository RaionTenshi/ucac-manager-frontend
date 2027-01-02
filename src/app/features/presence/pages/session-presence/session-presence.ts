import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { secondsClock } from '@core/calendar/services/seconds-clock';
import { Confirmation } from '@core/feedback/services/confirmation';
import { LeaveQuestion } from '@core/forms/services/leave-question';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { readAgainEvery } from '@core/http/services/repeated-reading';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { PRESENCE_STATUS_LOOKS } from '@core/presence/models/presence-status';
import { countdownOf } from '@core/presence/services/countdown';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { SESSION_STATE_LOOKS } from '@core/sessions/models/session-state-looks';
import { stateAt } from '@core/sessions/services/session-timing';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { ProgressRing } from '@shared/ui/atoms/progress-ring/progress-ring';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { ActionBar } from '@shared/ui/molecules/action-bar/action-bar';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { PeopleWall } from '@shared/ui/organisms/people-wall/people-wall';
import { plain } from '@shared/ui/organisms/search-select/search-options';
import { ReasonForm } from '@shared/ui/organisms/reason-form/reason-form';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { StatusReview } from '../../components/organisms/status-review/status-review';
import { PresenceSheet, SheetStudent } from '../../models/presence-sheet';
import { ChosenStatus, NamedChange } from '../../models/status-change';
import { MarkingQueue } from '../../services/marking-queue';
import { SheetApi } from '../../services/sheet-api';
import { finalMomentOf, openingsOf, sheetActionsOf, stageOf } from '../../services/sheet-stage';
import { changesOf, shownStatusOf, StatusDrafts, withDraft } from '../../services/status-review';

const REFRESH_MS = 5000;
/** On relit encore un peu après la fin, pour les dernières signatures. */
const AFTER_END_MS = 10_000;
/** Combien de minutes une signature reste ouverte. Le serveur accepte de 1 à 60. */
const DURATIONS = ['5', '10', '15', '30'] as const;
type Duration = (typeof DURATIONS)[number];
const LONGEST_REASON = 200;

type SheetPanel =
  { readonly kind: 'correct' } | { readonly kind: 'justify'; readonly student: SheetStudent };

/** P2 : la présence d'une séance, du premier appel aux statuts définitifs (PRS-02 à PRS-08). */
@Component({
  selector: 'app-session-presence',
  imports: [
    ActionBar,
    Breadcrumb,
    Button,
    ChoiceSwitch,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormPanel,
    Icon,
    LocalDatePipe,
    LocalNumberPipe,
    PeopleWall,
    ProgressRing,
    ReasonForm,
    RuleNotice,
    SearchBox,
    Skeleton,
    StatusChip,
    StatusReview,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './session-presence.html',
  host: { '(window:beforeunload)': 'warnBeforeReload($event)' },
})
export class SessionPresence {
  private readonly api = inject(SheetApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly names = inject(FullNamePipe);
  private readonly now = secondsClock();
  protected readonly online = inject(NetworkStatus).online;

  readonly sessionId = input.required({ transform: numberAttribute });

  private readonly reading = this.api.sheetResource(this.sessionId);
  private readonly yearList = inject(SchoolStructure).yearsResource();
  /** Une relecture qui échoue ne doit pas vider le mur : on garde la dernière feuille connue. */
  protected readonly sheet = linkedSignal<
    { readonly id: number; readonly read: PresenceSheet | null },
    PresenceSheet | null
  >({
    source: () => ({ id: this.sessionId(), read: valueOf(this.reading) }),
    computation: ({ id, read }, previous) =>
      read ?? (previous?.source.id === id ? previous.value : null),
  });
  private readonly readingFailure = computed(() => firstFailureOf([this.reading]));
  protected readonly failure = computed(() => (this.sheet() ? null : this.readingFailure()));
  /** La feuille affichée n'est peut-être plus à jour. */
  protected readonly outdated = computed(() => this.sheet() !== null && !!this.readingFailure());

  protected readonly stage = computed(() => {
    const sheet = this.sheet();
    return sheet && stageOf(sheet.session, this.now());
  });
  protected readonly look = computed(() => {
    const session = this.sheet()?.session;
    return session ? SESSION_STATE_LOOKS[stateAt(session, this.now())] : null;
  });
  private readonly yearOpen = computed(() => {
    const day = this.sheet()?.session.day ?? '';
    return (valueOf(this.yearList) ?? []).some(
      (one) => one.state === 'OPEN' && one.startDate <= day && day <= one.endDate,
    );
  });
  protected readonly actions = computed(() => {
    const sheet = this.sheet();
    return (
      sheet &&
      sheetActionsOf(
        sheet,
        {
          personId: this.account.user()?.personId,
          has: (permission) => this.account.has(permission),
        },
        this.yearOpen(),
        this.now(),
      )
    );
  });
  protected readonly parents = computed(() => [
    { label: this.text('timetable.title'), link: '/timetable' },
    {
      label: this.sheet()?.session.activity.name ?? this.text('sessions.one'),
      link: `/sessions/${this.sessionId()}`,
    },
  ]);

  // Les signatures ouvertes, et le mur.
  private readonly chosenNumber = signal<number | null>(null);
  private readonly openings = computed(() => {
    const sheet = this.sheet();
    return sheet ? openingsOf(sheet, this.now()) : [];
  });
  protected readonly shownOpening = computed(() => {
    const openings = this.openings();
    return openings.find((one) => one.number === this.chosenNumber()) ?? openings.at(-1) ?? null;
  });
  protected readonly openingOptions = computed(() =>
    this.openings().map((one) => ({
      value: String(one.number),
      label: this.text('presence.signature.number', { number: one.number }),
    })),
  );
  protected readonly countdown = computed(() => {
    const opening = this.shownOpening();
    if (!opening) {
      return null;
    }
    const duration = (Date.parse(opening.closesAt) - Date.parse(opening.openedAt)) / 1000;
    return countdownOf(opening.closesAt, this.now(), duration);
  });
  /** La prochaine signature que l'on peut ouvrir, dans l'ordre. */
  protected readonly nextSignature = computed(() => {
    const sheet = this.sheet();
    const opened = sheet?.openings.map((one) => one.number) ?? [];
    return sheet?.session.signatures.find((one) => !opened.includes(one.number)) ?? null;
  });
  protected readonly durations = computed(() =>
    DURATIONS.map((value) => ({ value, label: this.text('presence.minutes', { count: value }) })),
  );
  protected readonly duration = signal<Duration>('10');
  protected readonly marking = new MarkingQueue();
  protected readonly onlyMissing = signal(false);
  protected readonly search = signal('');

  private readonly everyone = computed(() => {
    const number = this.shownOpening()?.number;
    return (this.sheet()?.students ?? []).map((student) => {
      const mark = student.marks.find((one) => one.number === number);
      const lit = mark?.present ?? false;
      return {
        id: student.personId,
        name: this.names.transform(student),
        lit,
        state: this.markText(number, lit, mark?.signedAt ?? null, mark !== undefined),
        busy: this.marking.pending().has(student.personId),
      };
    });
  });
  protected readonly signedCount = computed(() => this.everyone().filter((one) => one.lit).length);
  protected readonly signedPercent = computed(() => {
    const total = this.everyone().length;
    return total === 0 ? 0 : (this.signedCount() / total) * 100;
  });
  protected readonly wall = computed(() => {
    const searched = plain(this.search());
    return this.everyone().filter(
      (one) => plain(one.name).includes(searched) && !(this.onlyMissing() && one.lit),
    );
  });

  // Les statuts.
  /** Personne n'est « absent » tant que rien n'est ouvert : il n'y a pas encore de statut. */
  protected readonly reviewShown = computed(() => {
    const stage = this.stage();
    const sheet = this.sheet();
    return (
      (stage === 'after' || stage === 'final' || (stage === 'during' && !!this.actions()?.set)) &&
      (sheet?.students ?? []).some((one) => shownStatusOf(one) !== null)
    );
  });
  protected readonly openedCount = computed(() => this.openings().length);
  /** Personne n'ouvre rien : les étudiants signent seuls, aux heures prévues. */
  protected readonly selfSigned = computed(
    () => this.sheet()?.session.activity.presenceMode === 'SELF_SIGNED',
  );
  protected readonly finalMoment = computed(() => {
    const session = this.sheet()?.session;
    return session ? schoolClockOf(finalMomentOf(session)) : null;
  });
  protected readonly drafts = signal<StatusDrafts>(new Map());
  protected readonly justifiedEditable = computed(
    () =>
      this.account.has(PERMISSIONS.correctPresence) ||
      this.account.has(PERMISSIONS.justifyPresence),
  );
  protected readonly changes = computed<readonly NamedChange[]>(() => {
    const students = this.sheet()?.students ?? [];
    return changesOf(this.drafts()).flatMap(({ personId, status }) => {
      const student = students.find((one) => one.personId === personId);
      return student
        ? [
            {
              personId,
              name: this.names.transform(student),
              before: shownStatusOf(student),
              after: status,
            },
          ]
        : [];
    });
  });
  protected readonly looks = PRESENCE_STATUS_LOOKS;
  protected readonly longestReason = LONGEST_REASON;

  /** Ce qui part sans panneau : ouvrir une signature, enregistrer les statuts. */
  protected readonly direct = new PanelState<never>();
  protected readonly panel = new PanelState<SheetPanel>();
  protected readonly panelRefusal = computed(() => this.messageOf(this.panel.failure()));
  protected readonly leaving = new LeaveQuestion();

  constructor() {
    readAgainEvery(
      () => {
        const session = this.sheet()?.session;
        const watching =
          session !== undefined &&
          (this.stage() === 'during' ||
            (this.stage() === 'after' &&
              this.now().getTime() < Date.parse(session.end) + AFTER_END_MS));
        const sending =
          this.direct.saving() || this.panel.saving() || this.marking.pending().size > 0;
        return watching && this.online() && !sending ? REFRESH_MS : null;
      },
      () => this.reading.reload(),
    );
  }

  async canLeave(): Promise<boolean> {
    if (!this.panel.canLeave()) {
      return false;
    }
    return this.drafts().size === 0 || this.leaving.ask();
  }

  protected warnBeforeReload(event: Event): void {
    if (this.drafts().size > 0) {
      event.preventDefault();
    }
  }

  protected showOpening(number: string): void {
    this.chosenNumber.set(Number(number));
  }

  protected openSignature(number: number): void {
    void this.direct.run(
      this.api.open(this.sessionId(), number, Number(this.duration())),
      (sheet) => {
        this.chosenNumber.set(number);
        this.reading.set(sheet);
      },
      () => this.reading.reload(),
    );
  }

  /** Un appui change la case : signé devient absent, et l'inverse (PRS-05). */
  protected toggle(studentId: number): void {
    const number = this.shownOpening()?.number;
    const person = this.everyone().find((one) => one.id === studentId);
    if (number === undefined || !person) {
      return;
    }
    void this.marking.add(
      studentId,
      () => this.api.mark(this.sessionId(), number, studentId, !person.lit),
      (sheet) => this.reading.set(sheet),
    );
  }

  protected choose({
    student,
    status,
  }: {
    readonly student: SheetStudent;
    readonly status: ChosenStatus;
  }): void {
    this.drafts.update((all) => withDraft(all, student, status));
  }

  protected forgetChanges(): void {
    this.drafts.set(new Map());
  }

  /** Après le délai d'un jour, c'est une correction : elle demande un motif. */
  protected save(): void {
    if (this.actions()?.correct) {
      this.panel.open({ kind: 'correct' });
      return;
    }
    void this.direct.run(
      this.api.setStatuses(this.sessionId(), changesOf(this.drafts()), null),
      (sheet) => this.statusesSaved(sheet),
      (failure) => this.readAfter(failure),
    );
  }

  protected giveReason(panel: SheetPanel, reason: string): void {
    if (panel.kind === 'justify') {
      void this.panel.run(
        this.api.justify(this.sessionId(), panel.student.personId, reason),
        (sheet) => {
          this.reading.set(sheet);
          this.confirmation.show('presence.done.justified');
        },
      );
      return;
    }
    void this.panel.run(
      this.api.setStatuses(this.sessionId(), changesOf(this.drafts()), reason),
      (sheet) => this.statusesSaved(sheet),
    );
  }

  protected panelTitle(panel: SheetPanel): string {
    return panel.kind === 'justify'
      ? this.text('presence.justify.title', { name: this.names.transform(panel.student) })
      : this.text('presence.correct.title');
  }

  protected reload(): void {
    reloadAll([this.reading, this.yearList]);
  }

  protected messageOf(failure: ApiFailure | null): string | null {
    return failure && (failure.message ?? this.text(failure.fallbackKey));
  }

  private statusesSaved(sheet: PresenceSheet): void {
    this.reading.set(sheet);
    this.forgetChanges();
    this.confirmation.show('presence.done.saved');
  }

  /** Le délai d'un jour vient de passer, ou la réponse s'est perdue : la feuille a pu changer. */
  private readAfter(failure: ApiFailure): void {
    if (failure.code === null || failure.code === 'PRESENCE_LOCKED') {
      this.reading.reload();
    }
  }

  private markText(
    number: number | undefined,
    lit: boolean,
    signedAt: string | null,
    marked: boolean,
  ): string {
    if (number === undefined) {
      return '';
    }
    if (lit) {
      return signedAt
        ? this.text('presence.sign.at', { time: schoolClockOf(signedAt).time })
        : this.text('presence.status.present');
    }
    return this.text(marked ? 'presence.sheet.markedAbsent' : 'presence.sheet.notSigned');
  }

  private text(key: string, params: Record<string, string | number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
