import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { longList, LongList } from '@core/http/services/long-list';
import { toNamed, toNamedList, toStaffChoice, toUsableGroups } from '../mappers/activity-mapper';
import { Named } from '../models/activity';
import { CompanyValues } from '../models/company';
import { HostChoice } from '../models/host-choice';
import { PrositGroup } from '../models/prosit-group';

/** Ce qu'on peut choisir pour une activité ou une séance : groupes, entreprises, intervenants. */
@Service()
export class ChoiceApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  groupsResource(
    placementId: () => number | undefined,
  ): HttpResourceRef<readonly PrositGroup[] | undefined> {
    return httpResource(
      () => {
        const id = placementId();
        return id === undefined ? undefined : `${this.baseUrl}/placements/${id}/groups`;
      },
      { parse: toUsableGroups },
    );
  }

  /** Le serveur donne les 50 premières : il faut chercher. */
  companiesResource(
    query: () => string | undefined,
  ): HttpResourceRef<readonly Named[] | undefined> {
    return httpResource(
      () => {
        const text = query();
        return text === undefined
          ? undefined
          : { url: `${this.baseUrl}/companies`, params: { query: text } };
      },
      { parse: toNamedList },
    );
  }

  sectorsResource(needed: () => boolean): HttpResourceRef<readonly Named[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/business-sectors` : undefined), {
      parse: toNamedList,
    });
  }

  /** Une entreprise déjà connue est rendue telle quelle, sans doublon. */
  addCompany(values: CompanyValues): Observable<Named> {
    return this.http.post(`${this.baseUrl}/companies`, values).pipe(map(toNamed));
  }

  /** Tout le personnel, avec l'état de son contrat. Demande le droit de voir le personnel. */
  staff(needed: () => boolean): LongList<HostChoice & { readonly ended: boolean }> {
    return longList(needed, `${this.baseUrl}/staff`, toStaffChoice);
  }
}
