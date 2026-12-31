import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { confirmInTurn } from './confirm-in-turn';
import { ConfirmationGroup } from './result-rules';

describe('confirmInTurn', () => {
  const groups: readonly ConfirmationGroup[] = [
    { result: 'PROMOTED', studentIds: [1] },
    { result: 'REPEATING', studentIds: [2] },
    { result: 'LEFT', studentIds: [3] },
  ];

  it('should send every group, in order', async () => {
    const sent: string[] = [];
    await firstValueFrom(
      confirmInTurn(groups, ({ result }) => {
        sent.push(result);
        return of(undefined);
      }),
    );
    expect(sent).toEqual(['PROMOTED', 'REPEATING', 'LEFT']);
  });

  it('should stop at the first refusal', async () => {
    const sent: string[] = [];
    const send = ({ result }: ConfirmationGroup): Observable<void> => {
      sent.push(result);
      return result === 'REPEATING' ? throwError(() => new Error('refused')) : of(undefined);
    };
    await expect(firstValueFrom(confirmInTurn(groups, send))).rejects.toThrow('refused');
    expect(sent).toEqual(['PROMOTED', 'REPEATING']);
  });
});
