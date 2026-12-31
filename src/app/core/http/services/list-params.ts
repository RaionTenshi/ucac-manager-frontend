/** Le nombre de lignes d'une page de l'annuaire. */
export const LIST_SIZE = 50;

/** Ce qu'on demande à une liste. Un filtre `null` n'est pas envoyé. */
export interface ListRequest {
  /** La première page est 0. */
  readonly page: number;
  readonly size?: number;
  readonly query?: string;
  readonly filters?: Readonly<Record<string, string | number | boolean | null>>;
}

export function listParams(request: ListRequest): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {
    page: request.page,
    size: request.size ?? LIST_SIZE,
  };
  const query = request.query?.trim();
  if (query) {
    params['query'] = query;
  }
  for (const [name, value] of Object.entries(request.filters ?? {})) {
    if (value !== null) {
      params[name] = value;
    }
  }
  return params;
}
