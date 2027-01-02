import { StatusLook } from '@shared/models/status-look';

/** Le résultat d'une séance pour un étudiant (PRS-06 à PRS-08). */
export const PRESENCE_STATUSES = ['PRESENT', 'LATE', 'ABSENT', 'JUSTIFIED'] as const;
export type PresenceStatus = (typeof PRESENCE_STATUSES)[number];

export const PRESENCE_STATUS_LOOKS: Readonly<Record<PresenceStatus, StatusLook>> = {
  PRESENT: { key: 'presence.status.present', tone: 'success', icon: 'check-circle' },
  LATE: { key: 'presence.status.late', tone: 'warning', icon: 'clock' },
  ABSENT: { key: 'presence.status.absent', tone: 'danger', icon: 'x' },
  JUSTIFIED: { key: 'presence.status.justified', tone: 'info', icon: 'file-text' },
};
