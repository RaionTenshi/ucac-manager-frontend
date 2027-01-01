import { Component, computed, inject, input, numberAttribute } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { CurrentPosition } from '@core/device/services/current-position';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { Coordinates } from '@shared/models/coordinates';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { BuildingCard } from '../../components/molecules/building-card/building-card';
import { BuildingForm } from '../../components/organisms/building-form/building-form';
import { SiteForm } from '../../components/organisms/site-form/site-form';
import { Building, BuildingValues } from '@core/school-structure/models/building';
import { Site, SiteValues } from '@core/school-structure/models/site';
import { SiteApi } from '../../services/site-api';

type SitePanel =
  | { readonly kind: 'edit' | 'delete'; readonly site: Site }
  | { readonly kind: 'new-building' }
  | { readonly kind: 'edit-building' | 'delete-building'; readonly building: Building };

/** P3 : où les étudiants d'un site peuvent signer leur présence. */
@Component({
  selector: 'app-site-detail',
  imports: [
    Breadcrumb,
    BuildingCard,
    BuildingForm,
    Button,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormPanel,
    Icon,
    RuleNotice,
    SiteForm,
    Skeleton,
    StatusChip,
    TranslocoPipe,
  ],
  templateUrl: './site-detail.html',
})
export class SiteDetail {
  private readonly api = inject(SiteApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly position = inject(CurrentPosition);
  private readonly router = inject(Router);

  readonly siteId = input.required({ transform: numberAttribute });

  private readonly site = this.api.siteResource(this.siteId);
  private readonly buildings = inject(SchoolStructure).buildingsResource(this.siteId);
  private readonly resources = [this.site, this.buildings];

  protected readonly failure = computed(() => firstFailureOf(this.resources));
  protected readonly view = computed(() => {
    const site = valueOf(this.site);
    const buildings = valueOf(this.buildings);
    return site && buildings
      ? {
          site,
          buildings,
          largestRadius: Math.max(0, ...buildings.items.map((one) => one.signingRadiusMeters)),
        }
      : null;
  });

  protected readonly canCreate = computed(() =>
    this.account.can(PERMISSIONS.createStructure, { siteId: this.siteId() }),
  );
  protected readonly canUpdate = computed(() =>
    this.account.can(PERMISSIONS.updateStructure, { siteId: this.siteId() }),
  );
  protected readonly canDeleteBuilding = computed(() =>
    this.account.can(PERMISSIONS.deleteStructure, { siteId: this.siteId() }),
  );
  /** Supprimer tout le site demande une portée « toute l'école ». */
  protected readonly canDeleteSite = computed(() =>
    this.account.can(PERMISSIONS.deleteStructure, {}),
  );
  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<SitePanel>();

  protected readonly locate = (): Promise<Coordinates> => this.position.read();

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected updateSite(site: Site, values: SiteValues): void {
    void this.panel.run(
      this.api.updateSite(site.id, values),
      (saved) => this.finish('structure.done.saved', saved.name),
      this.refused,
    );
  }

  protected deleteSite(site: Site): void {
    void this.panel.run(this.api.deleteSite(site.id), () => {
      this.confirmation.show('structure.done.siteDeleted', { name: site.name });
      void this.router.navigate(['/structure']);
    });
  }

  protected createBuilding(values: BuildingValues): void {
    void this.panel.run(
      this.api.createBuilding(this.siteId(), values),
      (saved) => this.finish('structure.done.buildingCreated', saved.name),
      this.refused,
    );
  }

  protected updateBuilding(building: Building, values: BuildingValues): void {
    void this.panel.run(
      this.api.updateBuilding(this.siteId(), building.id, values),
      (saved) => this.finish('structure.done.saved', saved.name),
      this.refused,
    );
  }

  protected deleteBuilding(building: Building): void {
    void this.panel.run(
      this.api.deleteBuilding(this.siteId(), building.id),
      () => this.finish('structure.done.buildingDeleted', building.name),
      this.refused,
    );
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  private readonly refused = (failure: ApiFailure): void => {
    // Quelqu'un l'a supprimé entre-temps : ce que montre la page n'est plus vrai.
    if (failure.code === 'ITEM_ARCHIVED') {
      this.reload();
    }
  };

  private finish(key: string, name: string): void {
    this.confirmation.show(key, { name });
    this.reload();
  }
}
