import { computed, signal, Signal } from '@angular/core';
import { Grant, Scope } from '@core/auth/models/grant';
import { targetScopeOf } from '../models/scope-looks';
import { Right } from '../models/role';

/** Un droit coché. Sa portée est `null` tant qu'on ne l'a pas choisie (ACC-08). */
export interface GrantChoice {
  readonly scope: Scope | null;
  readonly targetId: number | null;
}

export interface GrantChanges {
  readonly added: readonly Grant[];
  readonly removed: readonly Grant[];
  /** Le même droit, avec une autre portée ou une autre cible. */
  readonly changed: readonly { readonly from: Grant; readonly to: Grant }[];
}

/**
 * Les droits d'un rôle pendant qu'on les règle. Rien ne part avant « Enregistrer ». Chaque page crée
 * le sien.
 */
export class RoleDraft {
  private readonly chosen;

  /** Les droits cochés, par code. */
  readonly choices: Signal<ReadonlyMap<string, GrantChoice>>;
  /** Les droits cochés à qui il manque une portée ou une cible. */
  readonly incomplete = computed(() =>
    [...this.chosen()].filter(([, choice]) => !isComplete(choice)).map(([code]) => code),
  );
  readonly grants = computed<readonly Grant[]>(() =>
    [...this.chosen()].flatMap(([permission, { scope, targetId }]) =>
      scope === null ? [] : [{ permission, scope, targetId }],
    ),
  );
  readonly changes = computed(() => changesBetween(this.initial, this.grants()));
  readonly dirty = computed(() => {
    const { added, removed, changed } = this.changes();
    return this.incomplete().length + added.length + removed.length + changed.length > 0;
  });

  /** `initial` : les droits du rôle avant ces changements. */
  constructor(readonly initial: readonly Grant[] = []) {
    this.chosen = signal<ReadonlyMap<string, GrantChoice>>(
      new Map(initial.map((grant) => [grant.permission, choiceOf(grant)])),
    );
    this.choices = this.chosen.asReadonly();
  }

  /** Recocher un droit qu'on vient d'enlever lui rend sa portée d'avant. */
  check(right: Right): void {
    const before = this.initial.find((grant) => grant.permission === right.code);
    const only = right.scopes.length === 1 ? (right.scopes[0] ?? null) : null;
    this.set(right.code, before ? choiceOf(before) : { scope: only, targetId: null });
  }

  uncheck(code: string): void {
    this.chosen.update((all) => new Map([...all].filter(([one]) => one !== code)));
  }

  /** Une autre portée demande une autre cible. */
  setScope(code: string, scope: Scope): void {
    this.set(code, { scope, targetId: null });
  }

  setTarget(code: string, targetId: number | null): void {
    const choice = this.chosen().get(code);
    if (choice) {
      this.set(code, { ...choice, targetId });
    }
  }

  /** Ajoute des droits sans toucher à ceux déjà cochés. */
  add(grants: readonly Grant[]): void {
    this.chosen.update(
      (all) => new Map([...grants.map((one) => [one.permission, choiceOf(one)] as const), ...all]),
    );
  }

  /** Donne la même portée aux droits cochés parmi ceux-ci. Rend ceux qui ne l'acceptent pas. */
  spread(rights: readonly Right[], choice: GrantChoice): readonly string[] {
    const checked = rights.filter((right) => this.chosen().has(right.code));
    const { scope } = choice;
    if (scope === null) {
      return [];
    }
    for (const right of checked.filter((one) => one.scopes.includes(scope))) {
      this.set(right.code, choice);
    }
    return checked.filter((one) => !one.scopes.includes(scope)).map((one) => one.code);
  }

  private set(code: string, choice: GrantChoice): void {
    this.chosen.update((all) => new Map([...all, [code, choice]]));
  }
}

function choiceOf({ scope, targetId }: Grant): GrantChoice {
  return { scope, targetId };
}

function isComplete({ scope, targetId }: GrantChoice): boolean {
  return scope !== null && (targetScopeOf(scope) === null || targetId !== null);
}

export function changesBetween(before: readonly Grant[], after: readonly Grant[]): GrantChanges {
  const beforeOf = (code: string) => before.find((one) => one.permission === code);
  return {
    added: after.filter((one) => !beforeOf(one.permission)),
    removed: before.filter((one) => !after.some((other) => other.permission === one.permission)),
    changed: after.flatMap((to) => {
      const from = beforeOf(to.permission);
      return from && !sameGrant(from, to) ? [{ from, to }] : [];
    }),
  };
}

export function sameGrants(one: readonly Grant[], other: readonly Grant[]): boolean {
  return (
    one.length === other.length && one.every((grant) => other.some((it) => sameGrant(grant, it)))
  );
}

function sameGrant(one: Grant, other: Grant): boolean {
  return (
    one.permission === other.permission &&
    one.scope === other.scope &&
    one.targetId === other.targetId
  );
}
