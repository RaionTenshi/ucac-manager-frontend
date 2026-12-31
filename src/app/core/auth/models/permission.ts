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
  createYears: 'ANNEE.CREER',
  switchYears: 'ANNEE.OUVRIR_CLOTURER',
  prepareYears: 'PROGRESSION.CREER_RENTREE',
  viewProgressions: 'PROGRESSION.VOIR',
  decideResults: 'PROGRESSION.MODIFIER_STATUT',
  chooseTrainingPaths: 'PROGRESSION.MODIFIER_PFI',
  inviteUsers: 'UTILISATEUR.CREER',
  viewAccounts: 'UTILISATEUR.MODIFIER',
  switchAccounts: 'UTILISATEUR.ACTIVER_DESACTIVER',
  createRoles: 'ROLE.CREER',
  updateRoles: 'ROLE.MODIFIER',
  deleteRoles: 'ROLE.SUPPRIMER',
  assignRoles: 'ROLE.AFFECTER',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Un seul de ces droits suffit pour avoir quelque chose à faire dans « Années ». */
export const YEAR_PERMISSIONS: readonly Permission[] = [
  PERMISSIONS.createYears,
  PERMISSIONS.switchYears,
  PERMISSIONS.prepareYears,
  PERMISSIONS.viewProgressions,
  PERMISSIONS.decideResults,
  PERMISSIONS.chooseTrainingPaths,
];
