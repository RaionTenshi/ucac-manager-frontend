/** Les colonnes du fichier, dans l'ordre du modèle. Ce sont les noms que donne le serveur. */
export const IMPORT_COLUMNS = [
  'matricule',
  'lastName',
  'firstName',
  'sex',
  'birthDate',
  'birthPlace',
  'email',
  'phone',
  'promotion',
  'site',
] as const;
export type ImportColumn = (typeof IMPORT_COLUMNS)[number];
