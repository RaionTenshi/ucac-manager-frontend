import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { Role } from '../../../models/role';
import { aimsAtPromotion } from '../../../services/grant-copy';
import { ScopeTarget } from '../../../services/scope-targets';

export interface CopyRequest {
  readonly role: Role;
  /** La promotion que viseront les droits repris. `null` : ils gardent la leur. */
  readonly promotionId: number | null;
}

/** Reprendre les droits d'un autre rôle, en choisissant la promotion une seule fois. */
@Component({
  selector: 'app-copy-rights-form',
  imports: [FieldErrorPipe, FormField, FormFooter, LabelledField, SelectInput, TranslocoPipe],
  templateUrl: './copy-rights-form.html',
})
export class CopyRightsForm {
  /** `null` pendant le chargement. */
  readonly roles = input.required<readonly Role[] | null>();
  readonly promotions = input.required<readonly ScopeTarget[] | null>();

  readonly take = output<CopyRequest>();
  readonly abandon = output();

  /** Un seul rôle possible : il est déjà choisi. */
  private readonly values = linkedSignal(() => {
    const roles = this.roles();
    return { roleId: roles?.length === 1 ? String(roles[0]?.id) : '', promotionId: '' };
  });
  private readonly role = computed(() =>
    this.roles()?.find((one) => one.id === Number(this.values().roleId)),
  );
  protected readonly asksPromotion = computed(() => {
    const role = this.role();
    return role !== undefined && aimsAtPromotion(role) && !!this.promotions()?.length;
  });
  protected readonly fields = form(this.values, (path) => {
    required(path.roleId);
    required(path.promotionId, { when: () => this.asksPromotion() });
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const role = this.role();
      if (role) {
        const promotionId = this.asksPromotion() ? Number(this.values().promotionId) : null;
        this.take.emit({ role, promotionId });
      }
    });
  }
}
