import { faultySheetOf, fileProblemOf, LONGEST_FILE_BYTES } from './import-sheet';

describe('import sheet', () => {
  it('should sort the errors by line, then by column of the file', () => {
    const sheet = faultySheetOf([
      { line: 48, field: 'promotion', message: 'Promotion inconnue.' },
      { line: 12, field: 'email', message: 'Adresse invalide.' },
      { line: 12, field: 'matricule', message: 'Déjà utilisé.' },
      { line: 12, field: 'matricule', message: 'Deux fois dans le fichier.' },
    ]);
    expect(sheet.errorCount).toBe(4);
    expect(sheet.columns).toEqual(['matricule', 'email', 'promotion']);
    expect(sheet.rows.map((one) => one.line)).toEqual([12, 48]);
    expect(sheet.rows[0]?.causes.get('matricule')).toHaveLength(2);
  });

  it('should keep an error about a whole line, and leave out one without a line', () => {
    const sheet = faultySheetOf([
      { line: 3, field: null, message: 'Ligne vide.' },
      { line: null, field: 'heading', message: 'Colonne absente.' },
    ]);
    expect(sheet.columns).toEqual([null]);
    expect(sheet.errorCount).toBe(1);
  });

  it('should refuse a wrong, empty or heavy file before sending it', () => {
    expect(fileProblemOf({ name: 'Liste.XLSX', size: 10 })).toBeNull();
    expect(fileProblemOf({ name: 'liste.xlsm', size: 10 })).toBe('type');
    expect(fileProblemOf({ name: 'liste.xlsx', size: 0 })).toBe('empty');
    expect(fileProblemOf({ name: 'liste.xlsx', size: LONGEST_FILE_BYTES + 1 })).toBe('size');
  });
});
