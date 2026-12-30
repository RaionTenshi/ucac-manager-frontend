import { HttpErrorResponse } from '@angular/common/http';
import { Subject, throwError } from 'rxjs';
import { PanelState } from './panel-state';

describe('PanelState', () => {
  let panel: PanelState<string>;

  beforeEach(() => {
    panel = new PanelState<string>();
    panel.open('site');
  });

  it('should close at once when there is nothing to lose', () => {
    panel.requestClose();
    expect(panel.current()).toBeNull();
  });

  it('should ask before losing what was typed', () => {
    panel.edited();
    panel.requestClose();
    expect(panel.asking()).toBe(true);
    expect(panel.current()).toBe('site');
    panel.keepEditing();
    expect(panel.asking()).toBe(false);
    panel.requestClose();
    panel.close();
    expect(panel.current()).toBeNull();
    panel.open('department');
    expect(panel.dirty()).toBe(false);
  });

  it('should close the panel instead of leaving the page', () => {
    expect(panel.canLeave()).toBe(false);
    expect(panel.current()).toBeNull();
    expect(panel.canLeave()).toBe(true);
  });

  it('should send once, stay open meanwhile, then close', async () => {
    const answer = new Subject<number>();
    const done = vi.fn();
    const again = vi.fn();
    const running = panel.run(answer, done);
    await panel.run(answer, again);
    panel.requestClose();
    expect(panel.saving()).toBe(true);
    expect(panel.current()).toBe('site');
    answer.next(7);
    await running;
    expect(done).toHaveBeenCalledWith(7);
    expect(again).not.toHaveBeenCalled();
    expect(panel.current()).toBeNull();
    expect(panel.saving()).toBe(false);
  });

  it('should keep the panel open after a refusal', async () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { code: 'NAME_ALREADY_USED', message: 'Ce nom est déjà pris.' },
    });
    const done = vi.fn();
    const refused = vi.fn();
    await panel.run(
      throwError(() => error),
      done,
      refused,
    );
    expect(panel.current()).toBe('site');
    expect(panel.failure()?.code).toBe('NAME_ALREADY_USED');
    expect(panel.saving()).toBe(false);
    expect(refused).toHaveBeenCalledTimes(1);
    panel.edited();
    expect(panel.failure()).toBeNull();
    expect(done).not.toHaveBeenCalled();
  });
});
