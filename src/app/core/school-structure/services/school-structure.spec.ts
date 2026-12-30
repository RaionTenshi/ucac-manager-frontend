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
});
