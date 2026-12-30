/** Les droits que l'app connaît, avec le nom que leur donne l'API. */
export const PERMISSIONS = {
  viewStructure: 'REFERENTIEL.VOIR',
  createStructure: 'REFERENTIEL.CREER',
  updateStructure: 'REFERENTIEL.MODIFIER',
  deleteStructure: 'REFERENTIEL.SUPPRIMER',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
