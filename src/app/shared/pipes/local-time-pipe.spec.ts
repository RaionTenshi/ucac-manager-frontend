import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { LocalTimePipe } from './local-time-pipe';

describe('LocalTimePipe', () => {
  let language: string;

  function write(moment: string): string {
    return TestBed.inject(LocalTimePipe).transform(moment);
  }

  beforeEach(() => {
    language = 'fr';
    TestBed.configureTestingModule({
      providers: [
        LocalTimePipe,
        { provide: TranslocoService, useValue: { activeLang: () => language } },
      ],
    });
  });

  it('should write the time of a moment, on this device', () => {
    expect(write(new Date(2027, 0, 12, 8, 5).toISOString())).toBe('08:05');
  });

  it('should write nothing for a text that is not a moment', () => {
    expect(write('demain')).toBe('');
  });
});
