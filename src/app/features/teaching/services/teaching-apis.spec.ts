import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ActivityTypeApi } from './activity-type-api';
import { CourseModuleApi } from './course-module-api';
import { ProgrammeApi } from './programme-api';
import { TeachingUnitApi } from './teaching-unit-api';

describe('teaching APIs', () => {
  let server: HttpTestingController;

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

  const sent = (action: Observable<unknown>, method: string, url: string) => {
    // Seule la demande compte ici : une réponse vide est refusée par la vérification.
    action.subscribe({ error: () => undefined });
    const call = server.expectOne({ method, url });
    call.flush([]);
    return call.request.body as unknown;
  };

  it('should delete through the archive address, never with DELETE', () => {
    sent(TestBed.inject(CourseModuleApi).delete(4), 'POST', '/api/modules/4/archive');
    sent(TestBed.inject(TeachingUnitApi).delete(4), 'POST', '/api/teaching-units/4/archive');
    sent(TestBed.inject(ActivityTypeApi).delete(4), 'POST', '/api/activity-types/4/archive');
    sent(
      TestBed.inject(ProgrammeApi).remove(31, 7),
      'POST',
      '/api/placements/31/programme/7/archive',
    );
  });

  it('should create a version instead of changing the modules of a unit', () => {
    const body = sent(
      TestBed.inject(TeachingUnitApi).createVersion(4, [1, 2]),
      'POST',
      '/api/teaching-units/4/versions',
    );
    expect(body).toEqual({ moduleIds: [1, 2] });
  });

  it('should send the place of a unit in the shape of the API', () => {
    const api = TestBed.inject(ProgrammeApi);
    const place = { semesterId: 7, specialtyIds: [2] };
    const url = '/api/placements/31/programme';
    expect(sent(api.add(31, 8, place), 'POST', url)).toEqual({ unitId: 8, place });
    expect(sent(api.move(31, 7, place), 'PUT', `${url}/7`)).toEqual(place);
    expect(sent(api.replace(31, 7, 9), 'POST', `${url}/7/replace`)).toEqual({ unitId: 9 });
  });
});
