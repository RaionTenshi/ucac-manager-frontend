import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { PAGE_SIZE, toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { toBuilding, toSite } from '../mappers/structure-mappers';
import { Building, BuildingValues } from '../models/building';
import { Site, SiteValues } from '../models/site';

/** Les sites et leurs bâtiments. Les fonctions `...Resource` s'appellent en créant la page. */
@Service()
export class SiteApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/sites`;

  sitesResource(): HttpResourceRef<Page<Site> | undefined> {
    return httpResource(() => ({ url: this.url, params: { size: PAGE_SIZE } }), {
      parse: toPage(toSite),
    });
  }

  siteResource(id: () => number): HttpResourceRef<Site | undefined> {
    return httpResource(() => `${this.url}/${id()}`, { parse: toSite });
  }

  /** Sans numéro de site, rien n'est demandé. */
  buildingsResource(siteId: () => number | undefined): HttpResourceRef<Page<Building> | undefined> {
    return httpResource(
      () => {
        const id = siteId();
        return id === undefined
          ? undefined
          : { url: `${this.url}/${id}/buildings`, params: { size: PAGE_SIZE } };
      },
      { parse: toPage(toBuilding) },
    );
  }

  createSite(values: SiteValues): Observable<Site> {
    return this.http.post(this.url, values).pipe(map(toSite));
  }

  updateSite(id: number, values: SiteValues): Observable<Site> {
    return this.http.put(`${this.url}/${id}`, values).pipe(map(toSite));
  }

  /** Pour l'utilisateur, c'est une suppression. La base garde tout (GEN-01). */
  deleteSite(id: number): Observable<Site> {
    return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toSite));
  }

  createBuilding(siteId: number, values: BuildingValues): Observable<Building> {
    return this.http.post(`${this.url}/${siteId}/buildings`, values).pipe(map(toBuilding));
  }

  updateBuilding(siteId: number, id: number, values: BuildingValues): Observable<Building> {
    return this.http.put(`${this.url}/${siteId}/buildings/${id}`, values).pipe(map(toBuilding));
  }

  deleteBuilding(siteId: number, id: number): Observable<Building> {
    return this.http
      .post(`${this.url}/${siteId}/buildings/${id}/archive`, null)
      .pipe(map(toBuilding));
  }
}
