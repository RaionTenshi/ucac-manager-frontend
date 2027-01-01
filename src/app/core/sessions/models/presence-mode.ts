/** Qui ouvre la signature : personne, l'intervenant, ou l'étudiant lui-même sur place. */
export const PRESENCE_MODES = ['NONE', 'TEACHER', 'SELF_SIGNED'] as const;
export type PresenceMode = (typeof PRESENCE_MODES)[number];
