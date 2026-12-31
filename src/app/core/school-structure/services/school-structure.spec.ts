import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { SchoolStructure } from './school-structure';

describe('SchoolStructure', () => {
  it('should ask for nothing until the department is known', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    const server = TestBed.inject(HttpTestingController);
    const id = signal<number | undefined>(undefined);
    const classes = TestBed.runInInjectionContext(() =>
      TestBed.inject(SchoolStructure).classesResource(id),
    );
    TestBed.tick();
    server.expectNone(() => true);
    id.set(1);
    TestBed.tick();
    server.expectOne('/api/departments/1/classes?size=100').flush({ items: [], total: 0 });
    await new Promise((resolve) => setTimeout(resolve));
    expect(classes.value()).toEqual({ items: [], total: 0 });
    server.verify();
  });

  it('should gather the promotions of every department, once they are all read', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    const server = TestBed.inject(HttpTestingController);
    const { items } = TestBed.runInInjectionContext(() =>
      TestBed.inject(SchoolStructure).everyPromotion(() => true),
    );
    const next = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
    };
    TestBed.tick();
    const department = (id: number) => ({ id, name: `D${id}` });
    server
      .expectOne('/api/departments?size=100')
      .flush({ items: [department(1), department(2)], total: 2 });
    await next();
    const promotion = (id: number, departmentId: number) => ({ id, departmentId, name: `X${id}` });
    server
      .expectOne('/api/departments/1/promotions?size=100')
      .flush({ items: [promotion(4, 1)], total: 1 });
    await next();
    expect(items()).toBeNull();
    server
      .expectOne('/api/departments/2/promotions?size=100')
      .flush({ items: [promotion(5, 2)], total: 1 });
    await next();
    expect(items()?.map((one) => one.id)).toEqual([4, 5]);
    server.verify();
  });
});
