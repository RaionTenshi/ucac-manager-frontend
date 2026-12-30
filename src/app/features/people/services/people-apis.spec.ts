import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ContractApi } from './contract-api';
import { FamilyApi } from './family-api';
import { SkillApi } from './skill-api';
import { IMPORT_TIMEOUT_MS, StudentApi } from './student-api';

describe('people APIs', () => {
  let server: HttpTestingController;
  const contract = { id: 3, personId: 1, type: 'PERMANENT', state: 'ACTIVE' };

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

  it('should send a file with its year and give the server two minutes', () => {
    const created = vi.fn();
    const file = new File(['x'], 'students.xlsx');
    TestBed.inject(StudentApi).importFile(file, 12).subscribe(created);
    const call = server.expectOne('/api/imports/students?academicYearId=12');
    expect((call.request.body as FormData).get('file')).toBeInstanceOf(File);
    expect(call.request.timeout).toBe(IMPORT_TIMEOUT_MS);
    call.flush({ created: 40 });
    expect(created).toHaveBeenCalledWith(40);
  });

  it('should only confirm a duplicate when asked', () => {
    const api = TestBed.inject(StudentApi);
    const request = { personId: 5, matricule: 'X1', promotionId: 1, siteId: 1, academicYearId: 12 };
    api.create(request, false).subscribe();
    api.create(request, true).subscribe();
    const answer = { personId: 5, matricule: 'X1' };
    server.expectOne('/api/students?confirmDuplicate=false').flush(answer);
    server.expectOne('/api/students?confirmDuplicate=true').flush(answer);
  });

  it('should create a person and a contract in one call', () => {
    const done = vi.fn();
    const request = {
      personId: 5,
      contract: { type: 'PERMANENT', startDate: '2027-01-01', endDate: null, vacataireTerms: null },
    } as const;
    TestBed.inject(ContractApi).createStaff(request, false).subscribe(done);
    const call = server.expectOne('/api/staff?confirmDuplicate=false');
    expect(call.request.body).toEqual(request);
    call.flush({ person: { id: 5, nationalityIds: [], situations: ['STAFF'] } });
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ id: 5 }));
  });

  it('should write contracts at their own addresses, without any DELETE', () => {
    const api = TestBed.inject(ContractApi);
    api.terminate(3, { endDate: '2027-01-01', reason: 'Fin' }).subscribe();
    api.completeDates(3, { startDate: '2026-10-01', endDate: null }).subscribe();
    const end = server.expectOne('/api/contracts/3/terminate');
    const dates = server.expectOne('/api/contracts/3/dates');
    expect([end.request.method, dates.request.method]).toEqual(['POST', 'PUT']);
    end.flush(contract);
    dates.flush(contract);
  });

  it('should end a family link and name the next main contact', () => {
    TestBed.inject(FamilyApi).endLink(2, 4, 6).subscribe();
    const call = server.expectOne('/api/students/2/parents/4/end');
    expect(call.request.method).toBe('POST');
    expect(call.request.body).toEqual({ newMainContactId: 6 });
    call.flush(null);
  });

  it('should replace the whole list of qualifications', () => {
    TestBed.inject(SkillApi).saveQualifications(2, [1, 3]).subscribe();
    const call = server.expectOne('/api/persons/2/qualifications');
    expect(call.request.body).toEqual({ qualificationIds: [1, 3] });
    call.flush([]);
  });
});
