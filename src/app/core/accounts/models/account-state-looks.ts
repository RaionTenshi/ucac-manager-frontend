import { StatusLook } from '@shared/models/status-look';
import { AccountState } from './account';

export const ACCOUNT_STATE_LOOKS: Readonly<Record<AccountState, StatusLook>> = {
  ACTIVE: { key: 'accounts.state.active', tone: 'success', icon: 'check-circle' },
  INVITED: { key: 'accounts.state.invited', tone: 'info', icon: 'envelope' },
  NOT_INVITED: { key: 'accounts.state.notInvited', tone: 'inactive', icon: 'minus' },
  DEACTIVATED: { key: 'accounts.state.deactivated', tone: 'danger', icon: 'prohibit' },
};
