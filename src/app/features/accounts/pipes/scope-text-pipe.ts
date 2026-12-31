import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { Grant } from '@core/auth/models/grant';
import { SCOPE_LOOKS, TARGET_KEYS, targetScopeOf } from '../models/scope-looks';
import { TargetLists, targetNameOf } from '../services/scope-targets';

/** Jusqu'où va un droit : « Toute l'école », « Promotion X2028 ». */
@Pipe({ name: 'scopeText', pure: false })
export class ScopeTextPipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);

  transform(grant: Omit<Grant, 'permission'>, lists: TargetLists): string {
    const target = targetScopeOf(grant.scope);
    if (target === null || grant.targetId === null) {
      return this.transloco.translate<string>(SCOPE_LOOKS[grant.scope].key);
    }
    // Une cible supprimée n'est plus dans les listes : son numéro vaut mieux que rien.
    const name =
      targetNameOf(grant, lists) ??
      this.transloco.translate<string>('accounts.scopeTarget.number', { id: grant.targetId });
    return this.transloco.translate<string>(TARGET_KEYS[target], { name });
  }
}
