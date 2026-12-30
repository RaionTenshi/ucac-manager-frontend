import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ApiFailure } from '@core/http/models/api-failure';
import { PersonValues } from '../models/person';
import { Arrival, DETAILS_STEP, PERSON_STEP, REVIEW_STEP } from './arrival';
import { duplicateIdsOf } from './duplicate-check';
import { PersonApi } from './person-api';

const values = { firstName: 'Amina', lastName: 'Abena' } as PersonValues;
const known = { id: 14, firstName: 'Amina', lastName: 'Abena' };
const duplicate: ApiFailure = {
  code: 'PERSON_PROBABLE_DUPLICATE',
  message: 'Cette personne existe peut-être.',
  details: [{ field: 'existingPersonId', message: '14', line: null }],
} as unknown as ApiFailure;

describe('Arrival', () => {
  const person = vi.fn();
  let arrival: Arrival<string>;
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(() => {
    person.mockReset().mockReturnValue(of(known));
    const api = {
      person,
      peopleResource: () => ({
        hasValue: () => false,
        value: signal(undefined),
        error: signal(undefined),
        status: signal('idle'),
        isLoading: signal(false),
        reload: vi.fn(),
      }),
    } as unknown as PersonApi;
    arrival = TestBed.runInInjectionContext(() => new Arrival<string>(api));
  });

  it('should ask who first, then the details, then show the summary', () => {
    expect(arrival.step()).toBe(PERSON_STEP);
    arrival.choice.startNew();
    expect(arrival.step()).toBe(PERSON_STEP);
    arrival.choice.keepIdentity(values);
    expect(arrival.step()).toBe(DETAILS_STEP);
    arrival.review('X4');
    expect(arrival.step()).toBe(REVIEW_STEP);
  });

  it('should keep everything typed when going back', () => {
    arrival.choice.startNew();
    arrival.choice.keepIdentity(values);
    arrival.review('X4');
    arrival.changePerson();
    expect(arrival.choice.step()).toBe('create');
    expect(arrival.choice.values()).toBe(values);
    expect(arrival.details()).toBe('X4');
  });

  it('should send a known person by number, never with an identity', async () => {
    arrival.choice.choose(known);
    arrival.review('X4');
    const request = vi.fn().mockReturnValue(of('done'));
    const done = vi.fn();
    arrival.send(request, done);
    await settle();
    expect(request).toHaveBeenCalledWith({ personId: 14 }, 'X4');
    expect(done).toHaveBeenCalledWith('done');
    expect(arrival.canLeave()).toBe(true);
  });

  it('should show the person found on a duplicate, then use that record', async () => {
    arrival.choice.startNew();
    arrival.choice.keepIdentity(values);
    arrival.review('X4');
    arrival.send(() => throwError(() => duplicate), vi.fn());
    await settle();
    // Le refus passe par le lecteur central des erreurs : ici, on vérifie la lecture des numéros.
    expect(duplicateIdsOf(duplicate)).toEqual([14]);
    await arrival.duplicates.examine(duplicate);
    expect(arrival.duplicates.people()).toEqual([known]);
    arrival.useExisting(known as never);
    expect(arrival.choice.reference()).toEqual({ personId: 14 });
    expect(arrival.step()).toBe(REVIEW_STEP);
  });

  it('should ask before leaving a started form, but not an empty one', async () => {
    expect(arrival.canLeave()).toBe(true);
    arrival.choice.choose(known);
    arrival.review('X4');
    const leaving = arrival.canLeave();
    expect(arrival.leaving.asking()).toBe(true);
    arrival.leaving.answer(false);
    await expect(leaving).resolves.toBe(false);
  });

  it('should ignore duplicate numbers that are not numbers', () => {
    const odd = {
      ...duplicate,
      details: [{ field: 'existingPersonId', message: '../1', line: null }],
    };
    expect(duplicateIdsOf(odd)).toEqual([]);
    expect(duplicateIdsOf({ ...duplicate, code: 'OTHER' })).toEqual([]);
  });
});
