import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { CurrentPosition, PositionError } from '@core/device/services/current-position';
import { SignatureToSign } from '@core/presence/models/signature-to-sign';
import { Signing } from './signing';

const signature = (positionRequired: boolean): SignatureToSign => ({
  id: 8,
  sessionId: 1,
  activityName: 'Anglais',
  number: 1,
  closesAt: '2027-01-12T08:10:00Z',
  positionRequired,
  signed: false,
});
const DONE = { id: 8, sessionId: 1, signedAt: '2027-01-12T08:04:00Z' };

describe('Signing', () => {
  const read = vi.fn();
  let server: HttpTestingController;
  let signing: Signing;
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(() => {
    read.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
        { provide: CurrentPosition, useValue: { read } },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    signing = TestBed.runInInjectionContext(() => new Signing());
  });

  afterEach(() => server.verify());

  it('should sign with one call, even when pressed twice, and never ask for the position', async () => {
    const first = signing.sign(signature(false));
    const second = signing.sign(signature(false));
    await settle();
    const call = server.expectOne('/api/me/signatures/8');
    expect(call.request.body).toEqual({});
    expect(signing.signed()).toBeNull();
    call.flush(DONE);
    expect(await first).toBe(true);
    expect(await second).toBe(false);
    expect(signing.signed()).toEqual({ id: 8, at: DONE.signedAt });
    expect(read).not.toHaveBeenCalled();
  });

  it('should send the position when the student signs alone', async () => {
    read.mockResolvedValue({ latitude: 4, longitude: 9 });
    const done = signing.sign(signature(true));
    await settle();
    const call = server.expectOne('/api/me/signatures/8');
    expect(call.request.body).toEqual({ latitude: 4, longitude: 9 });
    call.flush(DONE);
    expect(await done).toBe(true);
  });

  it('should send nothing without the position, and say why', async () => {
    read.mockRejectedValueOnce(new PositionError('denied'));
    expect(await signing.sign(signature(true))).toBe(false);
    expect(signing.problem()?.adviceKey).toBe('presence.advice.denied');
    read.mockRejectedValueOnce(new PositionError('unavailable'));
    await signing.sign(signature(true));
    expect(signing.problem()?.adviceKey).toBe('presence.advice.unavailable');
  });

  it('should explain a refusal of the server, and a lost answer', async () => {
    read.mockResolvedValue({ latitude: 4, longitude: 9 });
    const refused = signing.sign(signature(true));
    await settle();
    server
      .expectOne('/api/me/signatures/8')
      .flush(
        { code: 'OUTSIDE_RADIUS', message: 'Trop loin.', requirement: 'PRS-04' },
        { status: 422, statusText: 'x' },
      );
    expect(await refused).toBe(false);
    expect(signing.problem()).toMatchObject({
      message: 'Trop loin.',
      adviceKey: 'presence.advice.tooFar',
    });
    const lost = signing.sign(signature(false));
    await settle();
    server.expectOne('/api/me/signatures/8').error(new ProgressEvent('error'));
    await lost;
    expect(signing.problem()?.adviceKey).toBe('presence.advice.lost');
    expect(signing.busy()).toBe(false);
  });
});
