import { computed, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { LeaveQuestion } from '@core/forms/services/leave-question';
import { PanelState } from '@core/forms/services/panel-state';
import { Person, PersonReference } from '../models/person';
import { DuplicateCheck } from './duplicate-check';
import { PersonApi } from './person-api';
import { PersonChoice } from './person-choice';

/** Les trois temps d'une arrivée : la personne, sa place ou son contrat, puis le résumé. */
export const PERSON_STEP = 0;
export const DETAILS_STEP = 1;
export const REVIEW_STEP = 2;

/**
 * La saisie d'une arrivée, commune à l'étudiant et au personnel. `Details` est ce qui change entre
 * les deux : l'inscription ou le contrat. À créer dans un champ de la page.
 */
export class Arrival<Details> {
  readonly choice: PersonChoice;
  readonly duplicates: DuplicateCheck;
  readonly sending = new PanelState<never>();
  readonly leaving = new LeaveQuestion();

  private readonly typed = signal<Details | null>(null);
  private readonly reviewing = signal(false);
  private readonly finished = signal(false);

  readonly details = this.typed.asReadonly();
  readonly step = computed(() => {
    if (this.choice.reference() === null) {
      return PERSON_STEP;
    }
    return this.reviewing() ? REVIEW_STEP : DETAILS_STEP;
  });
  readonly isDuplicate = computed(() => DuplicateCheck.concerns(this.sending.failure()));
  private readonly dirty = computed(
    () => !this.finished() && (this.sending.dirty() || this.typed() !== null),
  );

  constructor(api: PersonApi) {
    this.choice = new PersonChoice(api);
    this.duplicates = new DuplicateCheck(api);
  }

  review(details: Details): void {
    this.typed.set(details);
    this.reviewing.set(true);
  }

  changePerson(): void {
    this.sending.edited();
    this.reviewing.set(false);
    this.choice.goBack();
  }

  changeDetails(): void {
    this.sending.edited();
    this.reviewing.set(false);
  }

  /** Rien n'est créé avant cet envoi : la personne et le reste partent ensemble, ou rien. */
  send<Result>(
    request: (person: PersonReference, details: Details) => Observable<Result>,
    done: (result: Result) => void,
  ): void {
    const person = this.choice.reference();
    const details = this.typed();
    if (!person || details === null) {
      return;
    }
    void this.sending.run(
      request(person, details),
      (result) => {
        this.finished.set(true);
        done(result);
      },
      (failure) => {
        if (DuplicateCheck.concerns(failure)) {
          void this.duplicates.examine(failure);
        }
      },
    );
  }

  useExisting(person: Person): void {
    this.sending.edited();
    this.choice.choose(person);
  }

  canLeave(): boolean | Promise<boolean> {
    if (this.sending.saving()) {
      return false;
    }
    return this.dirty() ? this.leaving.ask() : true;
  }

  warnBeforeReload(event: Event): void {
    if (this.dirty()) {
      event.preventDefault();
    }
  }
}
