import { Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Grant, Scope, SCOPES } from '@core/auth/models/grant';
import { Button } from '@shared/ui/atoms/button/button';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { IconRadio, IconRadios } from '@shared/ui/molecules/icon-radios/icon-radios';
import { Right } from '../../../models/role';
import { SCOPE_LOOKS, targetScopeOf } from '../../../models/scope-looks';
import { RightTextPipe } from '../../../pipes/right-text-pipe';
import { ScopeTextPipe } from '../../../pipes/scope-text-pipe';
import { GrantUse, useOf } from '../../../services/right-reading';
import { GrantChoice } from '../../../services/role-draft';
import { ScopeTarget, TargetLists } from '../../../services/scope-targets';
import { ScopeTag } from '../../molecules/scope-tag/scope-tag';

interface RightRow {
  readonly right: Right;
  readonly choice: GrantChoice | undefined;
  /** Le droit coché, s'il a déjà une portée. */
  readonly grant: Grant | null;
  readonly use: GrantUse;
  readonly scopes: readonly IconRadio<Scope>[];
  readonly targets: readonly ScopeTarget[] | null;
  /** La cible actuelle n'est plus dans la liste : supprimée, ou impossible à lire. */
  readonly lostTarget: boolean;
  /** L'utilisateur n'a lui-même ce droit avec aucune portée utile (ACC-13). */
  readonly forbidden: boolean;
}

/** Régler les droits d'un domaine : cocher, puis dire jusqu'où va chacun (ACC-08). */
@Component({
  selector: 'app-domain-rights',
  imports: [
    Button,
    Checkbox,
    FormField,
    Icon,
    IconRadios,
    RightTextPipe,
    ScopeTag,
    ScopeTextPipe,
    SelectInput,
    StatusChip,
    TranslocoPipe,
  ],
  templateUrl: './domain-rights.html',
  host: { class: 'block' },
})
export class DomainRights {
  private readonly transloco = inject(TranslocoService);

  readonly rights = input.required<readonly Right[]>();
  readonly choices = input.required<ReadonlyMap<string, GrantChoice>>();
  readonly targets = input.required<TargetLists>();
  readonly mayGive = input.required<(grant: Grant) => boolean>();
  /** Les droits que le serveur vient de refuser, et ceux à qui il manque une portée. */
  readonly refused = input<readonly string[]>([]);
  readonly missing = input<readonly string[]>([]);
  readonly blocked = input(false);

  readonly check = output<Right>();
  readonly uncheck = output<string>();
  readonly chooseScope = output<{ readonly code: string; readonly scope: Scope }>();
  readonly chooseTarget = output<{ readonly code: string; readonly targetId: number | null }>();
  readonly spread = output<GrantChoice>();

  protected readonly rows = computed(() => this.rights().map((right) => this.rowOf(right)));

  /** Même portée pour tous : utile dès que deux droits cochés laissent un choix. */
  protected readonly common = signal<GrantChoice>({ scope: null, targetId: null });
  protected readonly commonScopes = computed<readonly IconRadio<Scope>[]>(() => {
    const rows = this.rows().filter((row) => row.choice && row.scopes.length > 1);
    return rows.length < 2
      ? []
      : SCOPES.filter((scope) =>
          rows.some((row) => row.scopes.some((one) => one.value === scope && !one.disabled)),
        ).map((scope) => this.radioOf(scope, false));
  });
  protected readonly commonTargets = computed(() => this.targetsOf(this.common().scope));
  protected readonly commonReady = computed(() => {
    const { scope, targetId } = this.common();
    return scope !== null && (targetScopeOf(scope) === null || targetId !== null);
  });

  protected toggle(row: RightRow): void {
    if (row.choice) {
      this.uncheck.emit(row.right.code);
    } else {
      this.check.emit(row.right);
    }
  }

  protected pickTarget(code: string, id: string): void {
    this.chooseTarget.emit({ code, targetId: id === '' ? null : Number(id) });
  }

  protected pickCommonScope(scope: Scope): void {
    this.common.set({ scope, targetId: null });
  }

  protected pickCommonTarget(id: string): void {
    this.common.update(({ scope }) => ({ scope, targetId: id === '' ? null : Number(id) }));
  }

  private rowOf(right: Right): RightRow {
    const choice = this.choices().get(right.code);
    const grant =
      choice && choice.scope !== null
        ? { permission: right.code, scope: choice.scope, targetId: choice.targetId }
        : null;
    const scopes = right.scopes.map((scope) =>
      this.radioOf(scope, !this.mayGiveScope(right.code, scope)),
    );
    const targets =
      this.targetsOf(choice?.scope ?? null)?.filter(
        (one) => grant && this.mayGive()({ ...grant, targetId: one.id }),
      ) ?? null;
    return {
      right,
      choice,
      grant,
      use: grant ? useOf(grant, [right]) : 'useful',
      scopes,
      targets,
      lostTarget: !!grant?.targetId && !targets?.some((one) => one.id === grant.targetId),
      forbidden: scopes.length > 0 && scopes.every((one) => one.disabled),
    };
  }

  /** Avec une cible, il suffit qu'une seule soit permise. Sans liste à montrer, on ne peut pas choisir. */
  private mayGiveScope(permission: string, scope: Scope): boolean {
    return targetScopeOf(scope) === null
      ? this.mayGive()({ permission, scope, targetId: null })
      : (this.targetsOf(scope)?.some((one) =>
          this.mayGive()({ permission, scope, targetId: one.id }),
        ) ?? false);
  }

  private targetsOf(scope: Scope | null): readonly ScopeTarget[] | null {
    const target = targetScopeOf(scope);
    return target && this.targets()[target];
  }

  private radioOf(scope: Scope, disabled: boolean): IconRadio<Scope> {
    const look = SCOPE_LOOKS[scope];
    const label = this.transloco.translate<string>(look.key, {}, this.transloco.activeLang());
    return { value: scope, label, icon: look.icon, disabled };
  }
}
