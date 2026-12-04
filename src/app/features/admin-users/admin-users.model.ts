export type UserProfileLabel = 'Étudiant' | 'Parent' | 'Permanent' | 'Vacataire';

export type TypeParent = 'Père' | 'Mère' | 'Tuteur';

export type StatutProgression = 'En cours' | 'Promu' | 'Redouble' | 'Démissionnaire' | 'Diplômé';

export type UserTab = 'all' | 'students' | 'parents' | 'permanents' | 'vacataires';

export type PermanentFilter = 'all' | 'activeTutors' | 'endedTutors' | 'withoutTutor';

export type UserFormMode = 'create' | 'edit' | 'profile';

export type CreatableProfile = 'etudiant' | 'permanent' | 'vacataire';

export interface AcademicYear {
  id: string;
  debut: string;
  fin: string;
  enCours: boolean;
}

export type AcademicYearDraft = Omit<AcademicYear, 'enCours'> & { enCours?: boolean };

export interface AnneePromoOption {
  id: string;
  promotion: string;
  classe: string;
  annee: string;
  label: string;
}

export interface StudentProgression {
  anneePromoId: string;
  annee: string;
  statut: StatutProgression;
}

export interface StudentProfile {
  sexe: 'M' | 'F';
  dateNaissance: string;
  lieuNaissance: string;
  nationalite: string;
  site: string;
  matricule: string;
  progressions: StudentProgression[];
}

export interface ParentLink {
  etudiantId: number;
  typeParent: TypeParent;
}

export interface TuteurProfile {
  dateFin?: string;
}

export interface ResponsableDepartement {
  departement: string;
  dateDebut: string;
  dateFin?: string;
}

export interface PermanentProfile {
  dateEmbauche: string;
  tuteur?: TuteurProfile;
  responsableDepartements: ResponsableDepartement[];
}

export interface VacataireProfile {
  qualification: string;
  fonctionActuelle?: string;
  premiereIntervention: string;
  grade?: string;
}

export interface AdminUser {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  email2?: string;
  telephone1: string;
  telephone2?: string;
  status: boolean;
  etudiant?: StudentProfile;
  parentLiens: ParentLink[];
  permanent?: PermanentProfile;
  vacataire?: VacataireProfile;
  rolesAttribues: string[];
}

export type AdminUserDraft = Omit<AdminUser, 'id'>;

export interface StudentOption {
  id: number;
  nom: string;
}

export interface ParentLinkResult {
  parentId?: number;
  parentDraft?: AccountDraft;
  link: ParentLink;
}

export interface AccountDraft {
  nom: string;
  prenom: string;
  email: string;
  email2?: string;
  telephone1: string;
  telephone2?: string;
  status: boolean;
}

export interface UserFormResult {
  account: AccountDraft;
  etudiant?: StudentProfile;
  permanent?: PermanentProfile;
  vacataire?: VacataireProfile;
  parentLiens?: ParentLink[];
  parents?: Array<{
    parentId?: number;
    account?: AccountDraft;
    typeParent: TypeParent;
  }>;
}

export interface CoherenceCheck {
  code: string;
  label: string;
  values: string[];
}
