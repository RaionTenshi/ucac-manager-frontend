import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ActivityApi } from './activity-api';
import { ChoiceApi } from './choice-api';
import { SessionApi } from './session-api';

describe('activity and session APIs', () => {
  let server: HttpTestingController;
  const draft = {
    start: 'a',
    end: 'b',
    description: null,
    hostIds: [],
    buildingId: null,
    signatures: [],
  };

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

  it('should send a whole series in one call', () => {
    const planned = vi.fn();
    TestBed.inject(SessionApi).plan(5, [draft, draft]).subscribe(planned);
    const call = server.expectOne('/api/activities/5/sessions');
    expect(call.request.body).toEqual({ sessions: [draft, draft] });
    call.flush([]);
    expect(planned).toHaveBeenCalledWith([]);
  });

  it('should only give a reason for a correction', () => {
    const api = TestBed.inject(SessionApi);
    api.change(42, draft, null).subscribe({ error: vi.fn() });
    api.change(42, draft, 'Erreur').subscribe({ error: vi.fn() });
    const bodies = server.match('/api/sessions/42').map((one) => one.request.body as unknown);
    expect(bodies).toEqual([{ session: draft }, { session: draft, reason: 'Erreur' }]);
  });

  it('should cancel and delete without any DELETE', () => {
    TestBed.inject(SessionApi).cancel(42, 'Grève').subscribe({ error: vi.fn() });
    TestBed.inject(SessionApi).markNotHeld(42, 'Grève').subscribe({ error: vi.fn() });
    TestBed.inject(ActivityApi).delete(5).subscribe({ error: vi.fn() });
    const addresses = ['/api/sessions/42/cancel', '/api/sessions/42/not-held'];
    for (const address of addresses) {
      const call = server.expectOne(address);
      expect([call.request.method, call.request.body]).toEqual(['POST', { reason: 'Grève' }]);
    }
    expect(server.expectOne('/api/activities/5/archive').request.method).toBe('POST');
  });

  it('should add a company', () => {
    const added = vi.fn();
    const values = { name: 'Port', city: 'Douala', sectorId: 1 };
    TestBed.inject(ChoiceApi).addCompany(values).subscribe(added);
    server.expectOne('/api/companies').flush({ id: 6, ...values });
    expect(added).toHaveBeenCalledWith({ id: 6, name: 'Port' });
  });
});
