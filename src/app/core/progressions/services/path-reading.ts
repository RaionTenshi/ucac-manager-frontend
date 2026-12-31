import { AccessTarget } from '@core/auth/models/grant';
import { Progression } from '../models/progression';

/** Les années d'un étudiant, de la plus récente à la plus ancienne. */
export function newestFirst(path: readonly Progression[]): readonly Progression[] {
  return [...path].sort((a, b) => b.yearStart.localeCompare(a.yearStart));
}

/** Où est un étudiant, pour savoir si un droit limité à une promotion ou un site va jusqu'à lui. */
export function studentTargetOf(path: readonly Progression[]): AccessTarget {
  const latest = newestFirst(path)[0];
  return latest ? targetOf(latest) : {};
}

export function targetOf(line: Progression): AccessTarget {
  return { promotionId: line.promotionId, departmentId: line.departmentId, siteId: line.siteId };
}

/**
 * Le motif d'un départ peut être délicat : l'étudiant et ses parents ne voient que les dates. Ce
 * n'est pas une protection, car le serveur l'envoie quand même.
 */
export function withoutReasons(path: readonly Progression[]): readonly Progression[] {
  return path.map((line) => ({
    ...line,
    departures: line.departures.map((one) => ({ ...one, reason: null, returnReason: null })),
  }));
}
