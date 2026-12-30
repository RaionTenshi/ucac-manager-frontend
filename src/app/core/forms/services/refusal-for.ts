import { ApiFailure } from '@core/http/models/api-failure';

/** Le message du serveur, s'il parle d'un champ précis : il s'affiche alors sous ce champ. */
export function refusalFor(failure: ApiFailure | null, code: string): string | null {
  return failure?.code === code ? failure.message : null;
}
