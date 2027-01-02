import { DOCUMENT, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { readAgainEvery } from './repeated-reading';

describe('readAgainEvery', () => {
  const delay = signal<number | null>(1000);
  let hidden: boolean;
  let reads: number;

  beforeEach(() => {
    vi.useFakeTimers();
    [hidden, reads] = [false, 0];
    delay.set(1000);
    vi.spyOn(TestBed.inject(DOCUMENT), 'hidden', 'get').mockImplementation(() => hidden);
    TestBed.runInInjectionContext(() => readAgainEvery(delay, () => reads++));
    TestBed.tick();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should read again until it is told to stop', () => {
    vi.advanceTimersByTime(2000);
    expect(reads).toBe(2);
    delay.set(null);
    TestBed.tick();
    vi.advanceTimersByTime(5000);
    expect(reads).toBe(2);
  });

  it('should wait while the screen is hidden, then read at once', () => {
    hidden = true;
    vi.advanceTimersByTime(3000);
    expect(reads).toBe(0);
    hidden = false;
    TestBed.inject(DOCUMENT).dispatchEvent(new Event('visibilitychange'));
    expect(reads).toBe(1);
  });
});
