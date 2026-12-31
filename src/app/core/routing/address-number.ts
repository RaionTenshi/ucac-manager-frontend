/** Un nombre entier lu dans l'adresse. N'importe qui peut l'écrire : une valeur fausse est ignorée. */
export function wholeNumber(text: string | undefined, smallest: number): number | null {
  const value = Number(text);
  return text && Number.isSafeInteger(value) && value >= smallest ? value : null;
}

/** Dans l'adresse, la première page s'écrit 1, comme pour un humain. Pour l'API, c'est 0. */
export function pageFrom(text: string | undefined): number {
  return (wholeNumber(text, 1) ?? 1) - 1;
}

export function pageTo(page: number): string | null {
  return page === 0 ? null : String(page + 1);
}
