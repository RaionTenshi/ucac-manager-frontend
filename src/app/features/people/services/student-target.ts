import { AccessTarget } from '@core/auth/models/grant';
import { Progression } from '../models/student';

/** Où est un étudiant, pour savoir si un droit limité à une promotion ou un site va jusqu'à lui. */
export function studentTargetOf(progressions: readonly Progression[]): AccessTarget {
  const latest = [...progressions].sort((a, b) => b.yearStart.localeCompare(a.yearStart))[0];
  return latest
    ? {
        promotionId: latest.promotionId,
        departmentId: latest.departmentId,
        siteId: latest.siteId,
      }
    : {};
}
