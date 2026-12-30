import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { TermsDraft, termsDraftOf, termsRules, termsValuesOf } from './terms-rules';

describe('terms rules', () => {
  const complete: TermsDraft = {
    categoryId: '2',
    outsidePosition: ' Ingénieur ',
    hourlyRate: 9000,
  };
  const isValid = (draft: TermsDraft, asked = true) =>
    TestBed.runInInjectionContext(() =>
      form(signal(draft), (path) => termsRules(path, () => asked))().valid(),
    );

  it('should leave a missing value empty instead of inventing one', () => {
    const draft = termsDraftOf({ categoryId: null, outsidePosition: null, hourlyRate: null });
    expect(draft).toEqual({ categoryId: '', outsidePosition: '', hourlyRate: null });
    expect(termsValuesOf(draft)).toBeNull();
  });

  it('should send clean values', () => {
    expect(termsValuesOf(complete)).toEqual({
      categoryId: 2,
      outsidePosition: 'Ingénieur',
      hourlyRate: 9000,
    });
  });

  it('should ask for the three values together, with a whole positive rate', () => {
    expect(isValid(complete)).toBe(true);
    expect(isValid({ ...complete, categoryId: '' })).toBe(false);
    expect(isValid({ ...complete, outsidePosition: '  ' })).toBe(false);
    expect(isValid({ ...complete, hourlyRate: 0 })).toBe(false);
    expect(isValid({ ...complete, hourlyRate: 10.5 })).toBe(false);
  });

  it('should ask for nothing on a permanent contract', () => {
    expect(isValid(termsDraftOf(null), false)).toBe(true);
  });
});
