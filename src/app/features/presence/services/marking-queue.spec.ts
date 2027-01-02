import { Subject, throwError } from 'rxjs';
import { PresenceSheet } from '../models/presence-sheet';
import { MarkingQueue } from './marking-queue';

describe('MarkingQueue', () => {
  const sheet = (id: number) => ({ session: { id } }) as PresenceSheet;
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  it('should send one mark at a time, in the order of the presses', async () => {
    const queue = new MarkingQueue();
    const [first, second] = [new Subject<PresenceSheet>(), new Subject<PresenceSheet>()];
    const sent: number[] = [];
    const shown: number[] = [];
    const show = (one: PresenceSheet) => void shown.push(one.session.id);
    void queue.add(1, () => (sent.push(1), first), show);
    void queue.add(2, () => (sent.push(2), second), show);
    void queue.add(1, () => (sent.push(3), second), show);
    await settle();
    expect(sent).toEqual([1]);
    expect([...queue.pending()]).toEqual([1, 2]);
    first.next(sheet(1));
    await settle();
    expect(sent).toEqual([1, 2]);
    second.next(sheet(2));
    await settle();
    expect(shown).toEqual([1, 2]);
    expect(queue.pending().size).toBe(0);
  });

  it('should keep a refusal, and go on with the next one', async () => {
    const queue = new MarkingQueue();
    const shown: number[] = [];
    void queue.add(
      1,
      () => throwError(() => new Error('x')),
      () => undefined,
    );
    await settle();
    expect(queue.failure()).not.toBeNull();
    const answer = new Subject<PresenceSheet>();
    void queue.add(
      2,
      () => answer,
      (one) => void shown.push(one.session.id),
    );
    expect(queue.failure()).toBeNull();
    await settle();
    answer.next(sheet(2));
    await settle();
    expect(shown).toEqual([2]);
  });
});
