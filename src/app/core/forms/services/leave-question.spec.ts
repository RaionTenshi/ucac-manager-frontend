import { LeaveQuestion } from './leave-question';

describe('LeaveQuestion', () => {
  it('should wait for the answer of the user', async () => {
    const question = new LeaveQuestion();
    const leaving = question.ask();
    expect(question.asking()).toBe(true);
    question.answer(true);
    expect(await leaving).toBe(true);
    expect(question.asking()).toBe(false);
  });

  it('should refuse an older request when a new one comes', async () => {
    const question = new LeaveQuestion();
    const first = question.ask();
    const second = question.ask();
    question.answer(true);
    expect(await first).toBe(false);
    expect(await second).toBe(true);
  });
});
