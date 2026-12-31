/** Les droits que l'app connaît, avec le nom que leur donne l'API. */
export const PERMISSIONS = {
  viewStructure: 'REFERENTIEL.VOIR',
  createStructure: 'REFERENTIEL.CREER',
  updateStructure: 'REFERENTIEL.MODIFIER',
  deleteStructure: 'REFERENTIEL.SUPPRIMER',
  viewStudents: 'ETUDIANT.VOIR',
  createStudents: 'ETUDIANT.CREER',
  updateStudents: 'ETUDIANT.MODIFIER',
  viewStaff: 'PERSONNEL.VOIR',
  createStaff: 'PERSONNEL.CREER',
  updateStaff: 'PERSONNEL.MODIFIER',
  manageExpertise: 'ENSEIGNEMENT.GERER_DOMAINES',
  viewProgressions: 'PROGRESSION.VOIR',
  inviteUsers: 'UTILISATEUR.CREER',
  viewAccounts: 'UTILISATEUR.MODIFIER',
  switchAccounts: 'UTILISATEUR.ACTIVER_DESACTIVER',
  createRoles: 'ROLE.CREER',
  updateRoles: 'ROLE.MODIFIER',
  deleteRoles: 'ROLE.SUPPRIMER',
  assignRoles: 'ROLE.AFFECTER',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
