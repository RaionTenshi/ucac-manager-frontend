import { ApiFailureDetail } from '@core/http/models/api-failure';
import { IMPORT_COLUMNS, ImportColumn } from '../models/import-column';

export interface FaultyRow {
  readonly line: number;
  /** Ce qui ne va pas dans chaque colonne en faute. */
  readonly causes: ReadonlyMap<ImportColumn | null, readonly string[]>;
}

export interface FaultySheet {
  /** Seulement les colonnes où il y a une erreur. `null` : l'erreur parle de toute la ligne. */
  readonly columns: readonly (ImportColumn | null)[];
  readonly rows: readonly FaultyRow[];
  readonly errorCount: number;
}

/** Range les erreurs du serveur comme dans une feuille Excel : une ligne, une colonne, une cause. */
export function faultySheetOf(details: readonly ApiFailureDetail[]): FaultySheet {
  const located = details.filter((one) => one.line !== null);
  const lines = [...new Set(located.map((one) => one.line ?? 0))].sort((a, b) => a - b);
  const rows = lines.map((line) => {
    const causes = new Map<ImportColumn | null, readonly string[]>();
    for (const detail of located.filter((one) => one.line === line)) {
      const column = columnOf(detail);
      causes.set(column, [...(causes.get(column) ?? []), detail.message]);
    }
    return { line, causes };
  });
  const faulty = new Set(located.map(columnOf));
  return {
    columns: [...IMPORT_COLUMNS, null].filter((column) => faulty.has(column)),
    rows,
    errorCount: located.length,
  };
}

function columnOf(detail: ApiFailureDetail): ImportColumn | null {
  return IMPORT_COLUMNS.find((column) => column === detail.field) ?? null;
}

/** Les limites du serveur : mieux vaut les dire avant un envoi inutile. */
export const LONGEST_FILE_BYTES = 1024 * 1024;
export type FileProblem = 'type' | 'size' | 'empty';

export function fileProblemOf(file: Pick<File, 'name' | 'size'>): FileProblem | null {
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    return 'type';
  }
  if (file.size === 0) {
    return 'empty';
  }
  return file.size > LONGEST_FILE_BYTES ? 'size' : null;
}
