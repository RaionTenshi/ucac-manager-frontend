import { concatMap, from, Observable, toArray } from 'rxjs';
import { ConfirmationGroup } from './result-rules';

/**
 * Envoie les groupes l'un après l'autre. Chaque envoi est tout ou rien, mais pas l'ensemble : au
 * premier refus, on s'arrête, et les groupes déjà passés restent confirmés.
 */
export function confirmInTurn(
  groups: readonly ConfirmationGroup[],
  send: (group: ConfirmationGroup) => Observable<void>,
): Observable<unknown> {
  return from(groups).pipe(concatMap(send), toArray());
}
