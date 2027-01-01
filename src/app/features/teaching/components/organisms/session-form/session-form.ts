import {
  booleanAttribute,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { applyEach, form, FormField, maxLength, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { schoolClockOf, toSchoolMoment } from '@core/calendar/services/school-time';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { PresenceMode } from '@core/sessions/models/presence-mode';
import { Session } from '@core/sessions/models/session';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { ChangeComparison } from '@shared/ui/molecules/change-comparison/change-comparison';
import { compareLists } from '@shared/ui/molecules/change-comparison/compared-items';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchSelect } from '@shared/ui/organisms/search-select/search-select';
import { SessionDraft } from '../../../models/session-draft';
import {
  LONGEST_NOTE,
  LONGEST_REASON,
  MOST_HOSTS,
  MOST_SESSIONS,
  MOST_SIGNATURES,
} from '../../../services/activity-limits';
import { SessionChoices } from '../../../services/session-choices';
import { refusalsBySession } from '../../../services/session-refusals';
import {
  hoursBetween,
  hoursOf,
  SignatureValues,
  toSessionDraft,
  weeklyDays,
} from '../../../services/session-series';

/** `plan` : une ou plusieurs séances. `change` : avant le début. `correct` : après, avec un motif. */
export type SessionFormTask = 'plan' | 'change' | 'correct';

export interface SessionFormValues {
  readonly sessions: readonly SessionDraft[];
  readonly reason: string | null;
}

const EMPTY_SIGNATURE: SignatureValues = { hours: null, from: '', to: '' };

/** Planifier des séances, en déplacer une, ou corriger une séance passée (PRG-10, PRG-19). */
@Component({
  selector: 'app-session-form',
  imports: [
    Button,
    ChangeComparison,
    Checkbox,
    FieldErrorPipe,
    FormField,
    FormFooter,
    Icon,
    LabelledField,
    LocalDatePipe,
    LocalNumberPipe,
    RouterLink,
    RuleNotice,
    SearchSelect,
    SelectInput,
    TextInput,
    TextLink,
    TranslocoPipe,
  ],
  providers: [LocalDatePipe],
  templateUrl: './session-form.html',
})
export class SessionForm {
  private readonly dates = inject(LocalDatePipe);
  private readonly transloco = inject(TranslocoService);

  readonly task = input.required<SessionFormTask>();
  readonly mode = input.required<PresenceMode>();
  /** La séance à changer. `null` pour planifier. */
  readonly initial = input<Session | null>(null);
  /** L'année, les intervenants et les bâtiments : la page les lit. */
  readonly choices = input.required<SessionChoices>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<SessionFormValues>();
  readonly abandon = output();
  /** Des dates refusées sont enlevées : l'ancien refus ne compte plus. */
  readonly adjust = output();

  private readonly values = linkedSignal(() => {
    const session = this.initial();
    return {
      day: session?.day ?? '',
      startTime: session?.startTime ?? '',
      endTime: session?.endTime ?? '',
      weekly: false,
      until: '',
      description: session?.description ?? '',
      hostIds: session?.hosts.map((one) => one.personId) ?? ([] as readonly number[]),
      buildingId: session?.building ? String(session.building.id) : '',
      signatures: session ? signaturesOf(session) : [],
      reason: '',
    };
  });
  protected readonly fields = form(this.values, (path) => {
    required(path.day);
    validate(path.day, ({ value }) => this.dayError(value()));
    required(path.startTime);
    validate(path.startTime, ({ value, valueOf }) =>
      this.startError(valueOf(path.day), value(), valueOf(path.endTime)),
    );
    required(path.endTime);
    validate(path.endTime, ({ value, valueOf }) =>
      value() && valueOf(path.startTime) && value() <= valueOf(path.startTime)
        ? { kind: 'timeOrder' }
        : undefined,
    );
    required(path.until, { when: ({ valueOf }) => valueOf(path.weekly) });
    validate(path.until, ({ value, valueOf }) =>
      valueOf(path.weekly) ? this.untilError(valueOf(path.day), value()) : undefined,
    );
    maxLength(path.description, LONGEST_NOTE);
    validate(path.hostIds, ({ value }) => {
      if (value().length > MOST_HOSTS) {
        return { kind: 'tooMany', most: MOST_HOSTS };
      }
      return this.mode() === 'TEACHER' && value().length === 0 ? { kind: 'required' } : undefined;
    });
    required(path.buildingId, { when: () => this.mode() === 'SELF_SIGNED' });
    applyEach(path.signatures, (signature) => {
      validate(signature.hours, ({ value }) =>
        (value() ?? 0) > 0 ? undefined : { kind: 'positive' },
      );
      validate(signature.from, ({ value, valueOf }) =>
        this.signatureError(value(), valueOf(path.startTime), valueOf(path.endTime)),
      );
      validate(signature.to, ({ value, valueOf }) =>
        value() && value() <= valueOf(signature.from)
          ? { kind: 'timeOrder' }
          : this.signatureError(value(), valueOf(path.startTime), valueOf(path.endTime)),
      );
    });
    requiredText(path.reason, LONGEST_REASON, () => this.task() === 'correct');
  });

  protected readonly canAddSignature = computed(
    () => this.values().signatures.length < MOST_SIGNATURES,
  );
  protected readonly duration = computed(() =>
    hoursBetween(this.values().startTime, this.values().endTime),
  );
  protected readonly signedHours = computed(() => hoursOf(this.values().signatures));
  /** 3 h + 1 h doivent faire une séance de 4 h (A10). */
  protected readonly hoursDiffer = computed(
    () => this.values().signatures.length > 0 && this.signedHours() !== this.duration(),
  );

  private readonly removed = signal<readonly string[]>([]);
  /** Tous les jours de l'envoi, avant d'en enlever. */
  private readonly everyDay = computed(() => {
    const { day, weekly, until } = this.values();
    return weekly ? weeklyDays(day, until) : day ? [day] : [];
  });
  protected readonly days = computed(() =>
    this.everyDay().filter((day) => !this.removed().includes(day)),
  );
  protected readonly removedCount = computed(() => this.everyDay().length - this.days().length);
  protected readonly noDayLeft = computed(
    () => this.everyDay().length > 0 && this.days().length === 0,
  );

  /** Les jours du dernier envoi : un refus donne leur place dans cette liste. */
  private readonly sent = signal<readonly string[]>([]);
  protected readonly refusedDays = computed(() =>
    [...refusalsBySession(this.failure())].flatMap(([place, reasons]) => {
      const day = this.sent()[place];
      return day ? [{ day, reasons: this.reasonsOf(reasons) }] : [];
    }),
  );
  protected readonly canDropRefused = computed(
    () => this.refusedDays().length > 0 && this.refusedDays().length < this.sent().length,
  );
  /** Le serveur n'a pas répondu : les séances sont peut-être enregistrées. */
  protected readonly lost = computed(
    () => this.failure() !== null && this.failure()?.code === null,
  );

  /** L'ancien moment et le nouveau, quand il change. */
  protected readonly comparison = computed(() => {
    const before = this.initial();
    const { day, startTime, endTime } = this.values();
    const same =
      day === before?.day && startTime === before.startTime && endTime === before.endTime;
    return before && !same && day && startTime && endTime
      ? compareLists(
          [{ id: 1, label: this.momentOf(before.day, before.startTime, before.endTime) }],
          [{ id: 2, label: this.momentOf(day, startTime, endTime) }],
        )
      : null;
  });

  /** Partager la séance en deux signatures, ou en ajouter une. */
  protected addSignature(): void {
    const isFirst = this.values().signatures.length === 0;
    const added = isFirst ? [EMPTY_SIGNATURE, EMPTY_SIGNATURE] : [EMPTY_SIGNATURE];
    this.values.update((all) => ({ ...all, signatures: [...all.signatures, ...added] }));
  }

  protected useOneSignature(): void {
    this.values.update((all) => ({ ...all, signatures: [] }));
  }

  protected removeSignature(place: number): void {
    this.values.update((all) => ({
      ...all,
      signatures: all.signatures.filter((_one, index) => index !== place),
    }));
  }

  protected removeDay(day: string): void {
    this.removed.update((days) => [...days, day]);
    this.adjust.emit();
  }

  protected restoreDays(): void {
    this.removed.set([]);
    this.adjust.emit();
  }

  protected dropRefused(): void {
    const refused = this.refusedDays().map((one) => one.day);
    this.removed.update((days) => [...days, ...refused]);
    this.adjust.emit();
  }

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      if (this.noDayLeft() || this.hoursDiffer()) {
        return;
      }
      const { buildingId, reason, ...values } = this.values();
      const shared = { ...values, buildingId: buildingId === '' ? null : Number(buildingId) };
      const days = this.days();
      this.sent.set(days);
      this.save.emit({
        sessions: days.map((day) => toSessionDraft(day, shared, this.mode())),
        reason: this.task() === 'correct' ? reason.trim() : null,
      });
    });
  }

  private dayError(day: string) {
    const year = this.choices().year();
    return day && year && (day < year.startDate || day > year.endDate)
      ? { kind: 'outsideDates' }
      : undefined;
  }

  /** Une séance se planifie avant son début, et se corrige après. Le serveur vérifie aussi. */
  private startError(day: string, startTime: string, endTime: string) {
    if (!day || !startTime) {
      return undefined;
    }
    const begins = Date.parse(toSchoolMoment(day, startTime));
    const isPast = begins <= Date.now();
    if (this.task() === 'correct') {
      return isPast ? undefined : { kind: 'mustBePast' };
    }
    // Une fin déjà en faute suffit : deux messages pour la même erreur gêneraient.
    return isPast && (!endTime || endTime > startTime) ? { kind: 'mustBeFuture' } : undefined;
  }

  private untilError(day: string, until: string) {
    if (!day || !until) {
      return undefined;
    }
    if (until < day) {
      return { kind: 'dateOrder' };
    }
    const count = weeklyDays(day, until).length;
    return count > MOST_SESSIONS ? { kind: 'tooMany', most: MOST_SESSIONS } : this.dayError(until);
  }

  private signatureError(time: string, startTime: string, endTime: string) {
    if (this.mode() !== 'SELF_SIGNED') {
      return undefined;
    }
    if (!time) {
      return { kind: 'required' };
    }
    return time < startTime || time > endTime ? { kind: 'outsideTimes' } : undefined;
  }

  private reasonsOf(
    reasons: ReturnType<typeof refusalsBySession> extends ReadonlyMap<number, infer R> ? R : never,
  ): readonly string[] {
    return reasons.flatMap(({ overlap, person }) => {
      if (overlap) {
        return [
          this.text('sessions.refusal.overlap', {
            who: overlap.who || this.text('common.nameMissing'),
            activity: overlap.otherActivity,
            from: schoolClockOf(overlap.otherStart).time,
            to: schoolClockOf(overlap.otherEnd).time,
          }),
        ];
      }
      return person === null
        ? []
        : [
            this.text('sessions.refusal.contract', {
              who: person || this.text('common.nameMissing'),
            }),
          ];
    });
  }

  private momentOf(day: string, from: string, to: string): string {
    const times = this.text('sessions.times', { from, to });
    return `${this.dates.transform(day, 'full')}, ${times}`;
  }

  private text(key: string, params: Record<string, string> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}

/** Une seule signature qui vaut toute la séance est le cas normal : on ne la montre pas. */
function signaturesOf({ signatures, startTime, endTime }: Session): readonly SignatureValues[] {
  const [first] = signatures;
  const isWhole =
    signatures.length === 1 &&
    first?.hours === hoursBetween(startTime, endTime) &&
    (first.from ?? startTime) === startTime &&
    (first.to ?? endTime) === endTime;
  return isWhole
    ? []
    : signatures.map(({ hours, from, to }) => ({ hours, from: from ?? '', to: to ?? '' }));
}
