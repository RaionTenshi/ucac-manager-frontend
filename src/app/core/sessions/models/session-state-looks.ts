import { StatusLook } from '@shared/models/status-look';
import { SessionState } from './session';

export const SESSION_STATE_LOOKS: Readonly<Record<SessionState, StatusLook>> = {
  PLANNED: { key: 'sessions.state.planned', tone: 'info', icon: 'calendar-blank' },
  RUNNING: { key: 'sessions.state.running', tone: 'success', icon: 'clock' },
  HELD: { key: 'sessions.state.held', tone: 'success', icon: 'check-circle' },
  CANCELLED: { key: 'sessions.state.cancelled', tone: 'danger', icon: 'prohibit' },
  NOT_HELD: { key: 'sessions.state.notHeld', tone: 'inactive', icon: 'minus' },
};
