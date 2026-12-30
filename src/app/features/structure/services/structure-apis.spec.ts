import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { DepartmentApi } from './department-api';
import { PlacementApi } from './placement-api';
import { SiteApi } from './site-api';
import { SpecialtyApi } from './specialty-api';

describe('structure APIs', () => {
  let server: HttpTestingController;

  const named = { id: 3, name: 'X', archivedAt: null };
  const placement = { id: 1, academicYearId: 12, classId: 2, promotionId: 7 };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('should ask for nothing until the department is known', async () => {
    const id = signal<number | undefined>(undefined);
    const classes = TestBed.runInInjectionContext(() =>
      TestBed.inject(DepartmentApi).classesResource(id),
    );
    TestBed.tick();
    server.expectNone(() => true);
    id.set(1);
    TestBed.tick();
    server
      .expectOne('/api/departments/1/classes?size=100&archived=false')
      .flush({ items: [], total: 0 });
    await new Promise((resolve) => setTimeout(resolve));
    expect(classes.value()).toEqual({ items: [], total: 0 });
  });

  it('should delete through the archive address, never with DELETE', () => {
    const sites = TestBed.inject(SiteApi);
    const departments = TestBed.inject(DepartmentApi);
    const calls = [
      [sites.deleteSite(3), '/api/sites/3/archive'],
      [sites.deleteBuilding(1, 3), '/api/sites/1/buildings/3/archive'],
      [departments.deleteDepartment(3), '/api/departments/3/archive'],
      [departments.deleteClass(1, 3), '/api/departments/1/classes/3/archive'],
      [departments.deletePromotion(1, 3), '/api/departments/1/promotions/3/archive'],
      [TestBed.inject(SpecialtyApi).delete(3), '/api/specialties/3/archive'],
    ] as const;
    for (const [action, address] of calls) {
      // Seule l'adresse compte ici : la réponse incomplète de certains éléments est refusée.
      action.subscribe({ error: () => undefined });
      const call = server.expectOne(address);
      expect(call.request.method).toBe('POST');
      call.flush(named);
    }
  });

  it('should place and withdraw a promotion for one year', () => {
    const api = TestBed.inject(PlacementApi);
    const placed = vi.fn();
    api.place(7, 12, 2).subscribe(placed);
    const put = server.expectOne('/api/promotions/7/placements/12');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ classId: 2 });
    put.flush(placement);
    expect(placed).toHaveBeenCalledWith(placement);

    const withdrawn = vi.fn();
    api.withdraw(7, 12).subscribe(withdrawn);
    const post = server.expectOne('/api/promotions/7/placements/12/withdraw');
    expect(post.request.method).toBe('POST');
    post.flush(null, { status: 204, statusText: 'No Content' });
    expect(withdrawn).toHaveBeenCalledTimes(1);
  });
});
