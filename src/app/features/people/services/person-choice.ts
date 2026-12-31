import { computed, signal } from '@angular/core';
import { Page } from '@core/http/models/page';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { PersonName } from '@shared/models/person-name';
import { PersonReference, PersonSummary, PersonValues } from '../models/person';
import { PersonApi } from './person-api';

/** Quelques résultats suffisent : au-delà, il faut préciser la recherche. */
export const PICKER_SIZE = 10;

/**
 * - `find` : on cherche d'abord si la personne existe déjà (USR-01) ;
 * - `create` : elle n'existe pas, on remplit son identité ;
 * - `ready` : on sait de qui il s'agit.
 */
export type ChoiceStep = 'find' | 'create' | 'ready';

/**
 * Choisir quelqu'un : une personne déjà connue, ou une nouvelle. Sert aux trois endroits qui en
 * créent une. À créer dans un champ de la page, car il lit l'API.
 */
export class PersonChoice {
  private readonly currentStep = signal<ChoiceStep>('find');
  private readonly searched = signal('');
  private readonly existing = signal<(PersonName & { readonly id: number }) | null>(null);
  private readonly typed = signal<PersonValues | null>(null);
  private readonly results;

  readonly step = this.currentStep.asReadonly();
  readonly query = this.searched.asReadonly();
  /** L'identité déjà remplie, pour la retrouver en revenant en arrière. */
  readonly values = this.typed.asReadonly();
  readonly found = computed<Page<PersonSummary> | null>(() => valueOf(this.results));
  readonly failure = computed(() => firstFailureOf([this.results]));

  /** Le nom de la personne choisie. */
  readonly name = computed<PersonName | null>(() => this.existing() ?? this.typed());
  readonly isNew = computed(() => this.existing() === null);
  /** Ce qu'il faut envoyer au serveur. */
  readonly reference = computed<PersonReference | null>(() => {
    const existing = this.existing();
    const values = this.typed();
    if (this.currentStep() !== 'ready') {
      return null;
    }
    return existing ? { personId: existing.id } : values && { person: values };
  });

  constructor(api: PersonApi) {
    this.results = api.peopleResource(() =>
      this.searched() === '' ? undefined : { page: 0, size: PICKER_SIZE, query: this.searched() },
    );
  }

  search(query: string): void {
    this.searched.set(query);
  }

  retry(): void {
    this.results.reload();
  }

  choose(person: PersonName & { readonly id: number }): void {
    this.existing.set(person);
    this.currentStep.set('ready');
  }

  startNew(): void {
    this.existing.set(null);
    this.currentStep.set('create');
  }

  keepIdentity(values: PersonValues): void {
    this.typed.set(values);
    this.currentStep.set('ready');
  }

  /** Une étape en arrière, sans rien perdre. */
  goBack(): void {
    this.currentStep.update((step) =>
      step === 'ready' && this.existing() === null ? 'create' : 'find',
    );
    this.existing.set(null);
  }

  reset(): void {
    this.currentStep.set('find');
    this.searched.set('');
    this.existing.set(null);
    this.typed.set(null);
  }
}
