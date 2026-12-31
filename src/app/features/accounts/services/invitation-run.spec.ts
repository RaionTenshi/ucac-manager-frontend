import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, Subject, throwError } from 'rxjs';
import { InvitationResult, Invitee } from '../models/invitation';
import { InvitationApi } from './invitation-api';
import { InvitationRun } from './invitation-run';

const people = (count: number): readonly Invitee[] =>
  Array.from({ length: count }, (_one, place) => ({
    personId: place + 1,
    firstName: null,
    lastName: `Personne ${place + 1}`,
    email: `p${place + 1}@exemple.test`,
    obstacle: null,
  }));
const answer = (personId: number, errorCode: string | null = null): InvitationResult => ({
  personId,
  accountId: personId,
  sent: errorCode === null,
  errorCode,
  errorMessage: errorCode && 'Refusé.',
});
const refusal = (code: string, status: number) =>
  throwError(
    () => new HttpErrorResponse({ status, error: { code, message: 'Non.', details: [] } }),
  );

type Invite = (ids: readonly number[], roleId: number | null) => Observable<InvitationResult[]>;

describe('InvitationRun', () => {
  const everyoneSent: Invite = (ids) => of(ids.map((id) => answer(id)));
  const invite = vi.fn<Invite>();
  const newRun = () => new InvitationRun({ invite } as unknown as InvitationApi);

  beforeEach(() => {
    invite.mockReset().mockImplementation(everyoneSent);
  });

  it('should send batches of fifty, one after the other', async () => {
    const run = newRun();
    await run.start(people(120), 7);
    expect(invite.mock.calls.map(([ids, role]) => [ids.length, role])).toEqual([
      [50, 7],
      [50, 7],
      [20, 7],
    ]);
    expect([run.sentCount(), run.done(), run.remaining().length]).toEqual([120, 120, 0]);
    expect(run.running()).toBe(false);
  });

  it('should finish the current batch when asked to stop, then resume', async () => {
    const first = new Subject<InvitationResult[]>();
    invite.mockReturnValueOnce(first);
    const run = newRun();
    const sending = run.start(people(60), null);
    run.stop();
    expect(run.stopping()).toBe(true);
    first.next(people(50).map((one) => answer(one.personId)));
    first.complete();
    await sending;
    expect(invite).toHaveBeenCalledTimes(1);
    expect(run.remaining()).toHaveLength(10);
    await run.resume();
    expect(run.sentCount()).toBe(60);
  });

  it('should ignore a second start while sending', async () => {
    const first = new Subject<InvitationResult[]>();
    invite.mockReturnValueOnce(first);
    const run = newRun();
    const sending = run.start(people(1), null);
    await run.start(people(3), null);
    first.next([answer(1)]);
    first.complete();
    await sending;
    expect(invite).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['no answer', throwError(() => new HttpErrorResponse({ status: 0 }))],
    ['a server that broke down on the way', refusal('INTERNAL_ERROR', 500)],
  ])('should never send again a batch with %s', async (_name, lost) => {
    invite.mockReturnValueOnce(lost);
    const run = newRun();
    await run.start(people(60), null);
    expect(run.unknown()).toHaveLength(50);
    await run.resume();
    expect(invite.mock.calls[1]?.[0]).toHaveLength(10);
    expect(run.sentCount()).toBe(10);
  });

  it('should be able to try again after a clear refusal', async () => {
    invite.mockReturnValueOnce(refusal('ROLE_NOT_ALLOWED', 403));
    const run = newRun();
    await run.start(people(2), 7);
    expect(run.failure()?.message).toBe('Non.');
    expect(run.unknown()).toHaveLength(0);
    expect(run.remaining()).toHaveLength(2);
  });

  it('should stop when Keycloak is down, and keep those people for later', async () => {
    invite.mockReturnValueOnce(of([answer(1), answer(2, 'IDENTITY_PROVIDER_UNAVAILABLE')]));
    const run = newRun();
    await run.start(people(2), null);
    expect(run.failure()?.message).toBe('Refusé.');
    expect(run.remaining().map((one) => one.personId)).toEqual([2]);
  });

  it('should retry some people without the role and keep the other answers', async () => {
    invite.mockReturnValueOnce(of([answer(1), answer(2, 'ROLE_PLANNED')]));
    const run = newRun();
    const two = people(2);
    await run.start(two, 7);
    expect(run.refusals().map((one) => one.person.personId)).toEqual([2]);
    await run.retryWithoutRole(two.slice(1));
    expect(invite).toHaveBeenLastCalledWith([2], null);
    expect([run.sentCount(), run.refusals().length]).toEqual([2, 0]);
  });
});
