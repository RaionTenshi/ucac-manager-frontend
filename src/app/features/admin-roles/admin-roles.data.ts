import { ActionOption, ModuleOption, Role } from './admin-roles.model';

// Liste provisoire : les modules réels seront confirmés avec la liste officielle des 11 modules.
export const MODULE_OPTIONS: ModuleOption[] = [
  { id: 'dashboard', label: 'Tableau de bord' },
  { id: 'notes', label: 'Notes' },
  { id: 'progression', label: 'Progression' },
  { id: 'annees', label: 'Années scolaires' },
  { id: 'equipment', label: 'Équipement' },
  { id: 'attendance', label: 'Présence' },
  { id: 'documents', label: 'Documents' },
  { id: 'utilisateurs', label: 'Utilisateurs' },
  { id: 'roles', label: 'Rôles' },
];

export const ACTION_OPTIONS: ActionOption[] = [
  { id: 'create', label: 'Créer' },
  { id: 'read', label: 'Voir' },
  { id: 'update', label: 'Modifier' },
  { id: 'delete', label: 'Supprimer' },
];

const ALL_PERMISSIONS = MODULE_OPTIONS.flatMap((module) =>
  ACTION_OPTIONS.map((action) => `${module.id}:${action.id}`),
);

const deduit = (
  id: number,
  code: string,
  libelle: string,
  description: string,
  permissions: string[],
): Role => ({
  id,
  code,
  libelle,
  modeAttribution: 'profil',
  systeme: true,
  description,
  permissions,
});

export const MOCK_ROLES: Role[] = [
  deduit(1, 'ETUDIANT', 'Étudiant', 'Suivi de ses notes, de son assiduité et de ses documents.', [
    'dashboard:read',
    'notes:read',
    'attendance:read',
    'documents:read',
  ]),
  deduit(2, 'PARENT', 'Parent', 'Suivi de la scolarité de ses enfants.', [
    'dashboard:read',
    'notes:read',
    'attendance:read',
  ]),
  deduit(3, 'PERMANENT', 'Permanent', 'Gestion pédagogique et administrative courante.', [
    'dashboard:read',
    'notes:read',
    'notes:update',
    'attendance:read',
    'attendance:update',
    'documents:read',
    'progression:read',
  ]),
  deduit(4, 'VACATAIRE', 'Vacataire', 'Saisie des notes et suivi de l’assiduité.', [
    'dashboard:read',
    'notes:read',
    'notes:update',
    'attendance:read',
    'documents:read',
    'progression:read',
  ]),
  deduit(5, 'TUTEUR', 'Tuteur', 'Suivi des étudiants dont il est le tuteur.', [
    'notes:read',
    'attendance:read',
  ]),
  deduit(
    6,
    'RESPONSABLE_FORMATION',
    'Responsable de formation',
    'Pilotage d’une formation et validation des notes.',
    [
      'notes:read',
      'notes:create',
      'notes:update',
      'notes:delete',
      'attendance:read',
      'utilisateurs:read',
    ],
  ),
  {
    id: 7,
    code: 'ADMINISTRATEUR',
    libelle: 'Administrateur',
    modeAttribution: 'manuel',
    systeme: true,
    description: 'Gestion des utilisateurs, rôles et paramétrage global.',
    permissions: [...ALL_PERMISSIONS],
  },
  {
    id: 8,
    code: 'REFERENT',
    libelle: 'Référent',
    modeAttribution: 'manuel',
    systeme: false,
    description: 'Consultation des notes et dépôt de documents.',
    permissions: ['dashboard:read', 'notes:read', 'documents:read', 'documents:create'],
  },
  {
    id: 9,
    code: 'ASSISTANTE',
    libelle: 'Assistante',
    modeAttribution: 'manuel',
    systeme: false,
    description: 'Gestion administrative des utilisateurs et des documents.',
    permissions: [
      'dashboard:read',
      'utilisateurs:read',
      'utilisateurs:create',
      'utilisateurs:update',
      'documents:read',
      'documents:create',
    ],
  },
];
