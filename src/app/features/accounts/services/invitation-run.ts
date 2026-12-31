import { computed, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiFailure } from '@core/http/models/api-failure';
import { toApiFailure } from '@core/http/services/to-api-failure';
import { InvitationResult, Invitee } from '../models/invitation';
import { InvitationApi } from './invitation-api';

/** Le plus grand nombre de personnes que l'API accepte en un appel. */
export const BATCH_SIZE = 50;

export interface InvitationRefusal {
  readonly person: Invitee;
  readonly result: InvitationResult;
}

/**
 * L'envoi des invitations, par paquets de 50, l'un après l'autre. Un paquet dont la réponse s'est
 * perdue n'est jamais renvoyé tout seul : certains recevraient deux emails.
 */
export class InvitationRun {
  private readonly people = signal<readonly Invitee[]>([]);
  private readonly role = signal<number | null>(null);
  private readonly results = signal<readonly InvitationResult[]>([]);
  private readonly lost = signal<readonly Invitee[]>([]);
  private readonly sending = signal(false);
  private readonly stopAsked = signal(false);
  private readonly problem = signal<ApiFailure | null>(null);

  readonly running = this.sending.asReadonly();
  readonly stopping = this.stopAsked.asReadonly();
  /** Pourquoi l'envoi s'est arrêté avant la fin. */
  readonly failure = this.problem.asReadonly();
  readonly roleId = this.role.asReadonly();
  /** Ceux dont on ne sait pas si l'email est parti. */
  readonly unknown = this.lost.asReadonly();
  readonly total = computed(() => this.people().length);
  readonly done = computed(() => this.results().length + this.lost().length);
  readonly sentCount = computed(() => this.results().filter((one) => one.sent).length);
  readonly refusals = computed<readonly InvitationRefusal[]>(() =>
    this.results()
      .filter((one) => !one.sent)
      .flatMap((result) => {
        const person = this.people().find((one) => one.personId === result.personId);
        return person ? [{ person, result }] : [];
      }),
  );
  /** Ceux pour qui rien n'a été tenté : on peut les reprendre sans risque. */
  readonly remaining = computed(() => {
    const treated = new Set([...this.results(), ...this.lost()].map((one): number => one.personId));
    return this.people().filter((one) => !treated.has(one.personId));
  });

  constructor(private readonly api: InvitationApi) {}

  async start(people: readonly Invitee[], roleId: number | null): Promise<void> {
    if (this.sending()) {
      return;
    }
    this.people.set(people);
    this.role.set(roleId);
    this.results.set([]);
    this.lost.set([]);
    await this.sendRemaining();
  }

  /** Reprend là où l'envoi s'est arrêté. */
  async resume(): Promise<void> {
    if (!this.sending()) {
      await this.sendRemaining();
    }
  }

  /** Réessaie pour quelques personnes refusées, sans leur donner le rôle. Les autres réponses restent. */
  async retryWithoutRole(people: readonly Invitee[]): Promise<void> {
    if (this.sending() || this.remaining().length > 0) {
      return;
    }
    const ids = new Set(people.map((one) => one.personId));
    this.results.update((all) => all.filter((one) => !ids.has(one.personId)));
    this.role.set(null);
    await this.sendRemaining();
  }

  /** Le paquet déjà parti se termine : ses emails sont peut-être en route. */
  stop(): void {
    this.stopAsked.set(this.sending());
  }

  private async sendRemaining(): Promise<void> {
    this.sending.set(true);
    this.stopAsked.set(false);
    this.problem.set(null);
    while (this.remaining().length > 0 && !this.stopAsked() && this.problem() === null) {
      await this.sendBatch(this.remaining().slice(0, BATCH_SIZE));
    }
    this.sending.set(false);
    this.stopAsked.set(false);
  }

  private async sendBatch(batch: readonly Invitee[]): Promise<void> {
    const ids = batch.map((one) => one.personId);
    try {
      const results = await firstValueFrom(this.api.invite(ids, this.role()));
      const isDown = (one: InvitationResult) => one.errorCode === 'IDENTITY_PROVIDER_UNAVAILABLE';
      this.results.update((all) => [...all, ...results.filter((one) => !isDown(one))]);
      // Keycloak ne répond plus : inutile d'envoyer la suite, elle serait refusée aussi.
      const down = results.find(isDown);
      if (down || results.length < batch.length) {
        this.problem.set(stoppedBy(down?.errorMessage ?? null));
      }
    } catch (error) {
      const failure = toApiFailure(error);
      this.problem.set(failure);
      // Un refus écrit par le serveur veut dire que rien n'est parti. Sans réponse, ou s'il est tombé
      // en panne en chemin, on ne sait pas.
      if (failure.code === null || failure.code === 'INTERNAL_ERROR') {
        this.lost.update((all) => [...all, ...batch]);
      }
    }
  }
}

function stoppedBy(message: string | null): ApiFailure {
  return {
    code: 'IDENTITY_PROVIDER_UNAVAILABLE',
    message,
    fallbackKey: 'errors.unexpected',
    requirement: null,
    details: [],
  };
}
