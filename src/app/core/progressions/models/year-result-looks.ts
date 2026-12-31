import { StatusLook } from '@shared/models/status-look';
import { YearResult } from './progression';

export const YEAR_RESULT_LOOKS: Readonly<Record<YearResult, StatusLook>> = {
  ENROLLED: { key: 'people.result.enrolled', tone: 'success', icon: 'check-circle' },
  PROMOTED: { key: 'people.result.promoted', tone: 'success', icon: 'stairs' },
  REPEATING: { key: 'people.result.repeating', tone: 'warning', icon: 'arrow-clockwise' },
  GRADUATED: { key: 'people.result.graduated', tone: 'success', icon: 'graduation-cap' },
  LEFT: { key: 'people.result.left', tone: 'inactive', icon: 'sign-out' },
};
