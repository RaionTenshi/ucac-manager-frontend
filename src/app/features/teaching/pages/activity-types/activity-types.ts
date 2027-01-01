import { Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { TypeCard } from '../../components/molecules/type-card/type-card';
import { TypeForm } from '../../components/organisms/type-form/type-form';
import { ActivityType, ActivityTypeValues } from '../../models/activity-type';
import { ActivityTypeApi } from '../../services/activity-type-api';

type TypePanel =
  | { readonly kind: 'new'; readonly type: null }
  | { readonly kind: 'edit' | 'delete'; readonly type: ActivityType };

/** P8 : les types d'activité, et ce que chacun demande. */
@Component({
  selector: 'app-activity-types',
  imports: [
    Button,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormPanel,
    Icon,
    RuleNotice,
    Skeleton,
    TranslocoPipe,
    TypeCard,
    TypeForm,
  ],
  templateUrl: './activity-types.html',
})
export class ActivityTypes {
  private readonly api = inject(ActivityTypeApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);

  private readonly typeList = this.api.typesResource();
  protected readonly failure = computed(() => firstFailureOf([this.typeList]));
  /** Les cours d'un côté, le reste de l'autre : c'est la première chose qui les distingue. */
  protected readonly groups = computed(() => {
    const types = valueOf(this.typeList);
    return (
      types &&
      [
        {
          key: 'teaching.types.withModule',
          types: types.filter((one) => one.behaviour.withModule),
        },
        {
          key: 'teaching.types.withoutModule',
          types: types.filter((one) => !one.behaviour.withModule),
        },
      ].filter((group) => group.types.length > 0)
    );
  });

  protected readonly canPlan = computed(() => this.account.can(PERMISSIONS.planTeaching, {}));
  protected readonly canDelete = computed(() => this.account.can(PERMISSIONS.deleteCourses, {}));
  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<TypePanel>();
  /** L'API ne dit pas d'avance qu'un type est utilisé : on l'apprend quand elle refuse. */
  private readonly usedTypes = signal<readonly number[]>([]);
  protected readonly heading = computed(() => {
    const type = this.panel.current()?.type;
    return type
      ? this.text('common.editNamed', { name: type.name })
      : this.text('teaching.types.new');
  });

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected isLocked(type: ActivityType | null): boolean {
    return type !== null && (type.defence || this.usedTypes().includes(type.id));
  }

  protected save(type: ActivityType | null, values: ActivityTypeValues): void {
    this.send(
      type ? this.api.update(type.id, values) : this.api.create(values),
      type ? 'teaching.done.saved' : 'teaching.done.typeCreated',
      type,
    );
  }

  protected delete(type: ActivityType): void {
    this.send(this.api.delete(type.id), 'teaching.done.typeDeleted', type);
  }

  protected reload(): void {
    this.typeList.reload();
  }

  private send(
    action: ReturnType<ActivityTypeApi['create']>,
    doneKey: string,
    type: ActivityType | null,
  ): void {
    void this.panel.run(
      action,
      (saved) => {
        this.confirmation.show(doneKey, { name: saved.name });
        this.reload();
      },
      (failure: ApiFailure) => {
        if (type && failure.code === 'ACTIVITY_TYPE_LOCKED') {
          this.usedTypes.update((ids) => [...ids, type.id]);
        } else if (failure.code === 'ITEM_ARCHIVED') {
          this.reload();
        }
      },
    );
  }

  private text(key: string, params: Record<string, string> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
