import { StatusLook } from '@shared/models/status-look';
import { InvitationObstacle } from './invitation';
import { PeriodState } from './role-period';

export const PERIOD_STATE_LOOKS: Readonly<Record<PeriodState, StatusLook>> = {
  CURRENT: { key: 'accounts.period.current', tone: 'success', icon: 'check-circle' },
  PLANNED: { key: 'accounts.period.planned', tone: 'info', icon: 'clock' },
  ENDED: { key: 'accounts.period.ended', tone: 'inactive', icon: 'x' },
  CANCELLED: { key: 'accounts.period.cancelled', tone: 'inactive', icon: 'prohibit' },
};

export const BLOCKED_LOOK: StatusLook = {
  key: 'accounts.period.blocked',
  tone: 'warning',
  icon: 'lock',
};

export const OBSTACLE_LOOKS: Readonly<Record<InvitationObstacle, StatusLook>> = {
  EMAIL_MISSING: { key: 'accounts.obstacle.missing', tone: 'warning', icon: 'warning-circle' },
  EMAIL_SHARED: { key: 'accounts.obstacle.shared', tone: 'warning', icon: 'users' },
};
