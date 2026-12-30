/** Une page d'une liste. `total` compte tous les éléments, même ceux qui ne sont pas dans `items`. */
export interface Page<T> {
  readonly items: readonly T[];
  readonly total: number;
}
