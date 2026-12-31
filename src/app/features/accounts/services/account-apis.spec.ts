import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { AccountApi } from './account-api';
import { INVITATION_TIMEOUT_MS, InvitationApi } from './invitation-api';
import { endOfDay, startOfDay } from './period-days';
import { RoleApi } from './role-api';

const ROLE = {
  id: 3,
  name: 'Pilote',
  allRights: false,
  staffOnly: true,
  archivedAt: null,
  permissions: [{ permission: 'COURS.VOIR', scope: 'PROMOTION', targetId: 4 }],
};
const PERIOD = {
  accountId: 1,
  personId: 2,
  lastName: 'Abena',
  roleId: 3,
  roleName: 'Pilote',
  staffOnly: true,
  start: '2026-10-01T00:00:00+01:00',
  end: null,
  state: 'CURRENT',
  inForce: false,
};

describe('account APIs', () => {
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

  it('should turn the chosen days into moments, and leave out what starts now', () => {
    const api = TestBed.inject(AccountApi);
    const given = vi.fn();
    api.giveRole(1, { roleId: 3, firstDay: null, lastDay: null }).subscribe(given);
    const now = server.expectOne('/api/accounts/1/roles');
    expect(now.request.body).toEqual({ roleId: 3, start: null, end: null });
    now.flush([PERIOD]);
    expect(given).toHaveBeenCalledWith([expect.objectContaining({ inForce: false, end: null })]);

    api.giveRole(1, { roleId: 3, firstDay: '2027-02-01', lastDay: '2027-06-30' }).subscribe();
    const later = server.expectOne('/api/accounts/1/roles');
    expect(later.request.body).toEqual({
      roleId: 3,
      start: startOfDay('2027-02-01'),
      end: endOfDay('2027-06-30'),
    });
    later.flush([]);
  });

  it('should refuse a period whose state it does not know', () => {
    const failed = vi.fn();
    TestBed.inject(AccountApi).endRole(1, 3).subscribe({ error: failed });
    server.expectOne('/api/accounts/1/roles/3/end').flush([{ ...PERIOD, state: 'PAUSED' }]);
    expect(failed).toHaveBeenCalled();
  });

  it('should replace the rights of a role, without an empty target', () => {
    const saved = vi.fn();
    TestBed.inject(RoleApi)
      .replaceGrants(3, [
        { permission: 'COURS.VOIR', scope: 'PROMOTION', targetId: 4 },
        { permission: 'COURS.CREER', scope: 'SCHOOL', targetId: null },
      ])
      .subscribe(saved);
    const call = server.expectOne({ method: 'PUT', url: '/api/roles/3/permissions' });
    expect(call.request.body).toEqual({
      permissions: [
        { permission: 'COURS.VOIR', scope: 'PROMOTION', targetId: 4 },
        { permission: 'COURS.CREER', scope: 'SCHOOL' },
      ],
    });
    call.flush(ROLE);
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ deleted: false }));
  });

  it('should delete a role through its archive address', () => {
    const done = vi.fn();
    TestBed.inject(RoleApi).delete(3).subscribe(done);
    server
      .expectOne({ method: 'POST', url: '/api/roles/3/archive' })
      .flush({ ...ROLE, archivedAt: '2027-01-01T00:00:00Z' });
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ deleted: true }));
  });

  it('should give the server two minutes to send the emails', () => {
    const api = TestBed.inject(InvitationApi);
    api.invite([1, 2], null).subscribe();
    api.invite([1], 3).subscribe();
    const [plain, withRole] = server.match('/api/accounts/invitations');
    expect(plain?.request.body).toEqual({ personIds: [1, 2] });
    expect(plain?.request.timeout).toBe(INVITATION_TIMEOUT_MS);
    expect(withRole?.request.body).toEqual({ personIds: [1], roleId: 3 });
  });

  it('should read a whole promotion, page after page', () => {
    const found = vi.fn();
    TestBed.inject(InvitationApi).allOfPromotion(4).subscribe(found);
    const person = (personId: number) => ({ personId, lastName: 'Essai' });
    for (const page of [0, 1]) {
      const call = server.expectOne((one) => one.url === '/api/accounts/invitable');
      expect(call.request.params.get('page')).toBe(String(page));
      expect(call.request.params.get('promotionId')).toBe('4');
      call.flush({ items: [person(page)], total: 150 });
    }
    expect(found).toHaveBeenCalledWith([
      expect.objectContaining({ personId: 0 }),
      expect.objectContaining({ personId: 1 }),
    ]);
  });
});
