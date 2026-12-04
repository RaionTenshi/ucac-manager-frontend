import { TestBed } from '@angular/core/testing';
import { Auth } from './auth';

describe('Auth', () => {
  let service: Auth;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Auth);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should allow every permission with the wildcard mock user', () => {
    expect(service.can('notes', 'delete')).toBe(true);
    expect(service.can('unknown-module', 'read')).toBe(true);
  });
});
