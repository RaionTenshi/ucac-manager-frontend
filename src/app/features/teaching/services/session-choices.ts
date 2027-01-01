import { HttpResourceRef } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { valueOf } from '@core/http/services/resource-reading';
import { PresenceMode } from '@core/sessions/models/presence-mode';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { SearchOption } from '@shared/ui/organisms/search-select/search-options';
import { HostChoice } from '../models/host-choice';
import { ChoiceApi } from './choice-api';

/** Ce que la page sait déjà de la séance. */
export interface SessionContext {
  /** Rien n'est lu tant que le formulaire n'est pas ouvert. */
  readonly needed: () => boolean;
  readonly mode: () => PresenceMode | null;
  readonly siteId: () => number | undefined;
  readonly year: () => AcademicYear | null;
  /** Ceux qui animent déjà la séance, même si leur contrat est fini depuis. */
  readonly currentHosts: () => readonly HostChoice[];
}

/** Entre quoi choisir pour planifier ou changer une séance. À créer avec la page. */
export class SessionChoices {
  private readonly structure = inject(SchoolStructure);
  private readonly account = inject(CurrentAccount);
  private readonly names = inject(FullNamePipe);

  /** Choisir un intervenant demande de voir le personnel. */
  readonly canPickHosts = computed(() => this.account.has(PERMISSIONS.viewStaff));
  readonly canReadBuildings = computed(() => this.account.has(PERMISSIONS.viewStructure));
  readonly year = computed(() => this.context.year());
  readonly siteId = computed(() => this.context.siteId());

  private readonly staff = inject(ChoiceApi).staff(
    () => this.context.needed() && this.canPickHosts(),
  );
  private readonly buildingPage = this.structure.buildingsResource(() =>
    this.context.needed() && this.canReadBuildings() && this.context.mode() === 'SELF_SIGNED'
      ? this.siteId()
      : undefined,
  );
  readonly resources: readonly HttpResourceRef<unknown>[] = [
    ...this.staff.resources,
    this.buildingPage,
  ];

  /** `null` pendant la lecture. */
  readonly buildings = computed(() => valueOf(this.buildingPage)?.items ?? null);

  constructor(private readonly context: SessionContext) {}

  /** Le personnel sous contrat, et ceux qui animent déjà. `null` pendant la lecture. */
  hostOptions(): readonly SearchOption[] | null {
    const current = this.context.currentHosts();
    if (!this.canPickHosts()) {
      return this.toOptions(current);
    }
    const staff = this.staff.items();
    const usable = staff?.filter(
      (one) => !one.ended && !current.some(({ personId }) => personId === one.personId),
    );
    return usable ? this.toOptions([...current, ...usable]) : null;
  }

  private toOptions(people: readonly HostChoice[]): readonly SearchOption[] {
    return people.map((one) => ({ id: one.personId, label: this.names.transform(one) }));
  }
}
